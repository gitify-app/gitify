import Ajv from 'ajv';

import schema from '../../shared/config.schema.json';
import type { ConfigDocument, ConfigPatch } from '../../shared/configuration';

// Keep schema defaults as editor hints. Inserting them would turn a sparse
// dotfile into a snapshot of every default on the next settings change.
const options = { strict: true, ownProperties: true };
const validate = new Ajv(options).compile<ConfigDocument>(schema);
// Only mutate freshly parsed file contents. CLI checks and IPC writes stay strict.
const clean = new Ajv({ ...options, removeAdditional: true }).compile<ConfigDocument>(schema);

function isRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const prototype = Object.getPrototypeOf(value);
  return prototype === null || prototype === Object.prototype;
}

export function validateConfig(
  value: unknown,
  mode: 'strict' | 'file' = 'strict',
): asserts value is ConfigDocument {
  const check = mode === 'file' ? clean : validate;
  if (!check(value)) {
    // Paths contain only declared properties and array indices. Never echo
    // unknown property names, submitted values or raw parser errors.
    const error = check.errors?.[0];
    const message = error?.keyword === 'pattern' ? 'has an invalid format' : error?.message;
    throw new Error(`${error?.instancePath || '/'} ${message ?? 'is invalid'}`);
  }

  // Unlike JSON, Electron IPC can carry Maps, Dates and undefined. Accepting
  // these as optional records could silently erase preferences on save.
  for (const [path, record] of [
    ['/', value],
    ['/settings', value.settings],
    ['/filters', value.filters],
  ] as const) {
    if (record !== undefined && (!isRecord(record) || Object.values(record).includes(undefined))) {
      throw new Error(`${path} must be a JSON object`);
    }
  }
}

/** Salvage supported preferences independently when importing older local storage. */
export function sanitizeLegacy(patch: unknown): ConfigPatch {
  const clean: ConfigPatch = {};
  if (!isRecord(patch)) {
    return clean;
  }

  for (const section of ['settings', 'filters'] as const) {
    const source = patch[section];
    if (!isRecord(source)) {
      continue;
    }

    const fields: Record<string, unknown> = {};
    for (const key of Object.keys(schema.properties[section].properties)) {
      if (!Object.hasOwn(source, key)) {
        continue;
      }

      const value = source[key];
      if (section === 'filters' && Array.isArray(value)) {
        const items = [...new Set(value)].filter((item) =>
          validate({ filters: { [key]: [item] } }),
        );
        if (items.length) {
          fields[key] = items;
        }
      } else if (value !== undefined && validate({ [section]: { [key]: value } })) {
        fields[key] = value;
      }
    }

    if (Object.keys(fields).length) {
      clean[section] = fields;
    }
  }

  return clean;
}
