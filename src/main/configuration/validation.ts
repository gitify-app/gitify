import type { z } from 'zod';

import { configFileSchema, configSchema } from '../../shared/configSchema';
import type { ConfigDocument, ConfigPatch } from '../../shared/configuration';

function isRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const prototype = Object.getPrototypeOf(value);
  return prototype === null || prototype === Object.prototype;
}

// Zod messages can quote submitted keys and values. Report only constraints
// from the schema and paths through declared properties and array indices.
function describeIssue(issue: z.core.$ZodIssue): string {
  switch (issue.code) {
    case 'unrecognized_keys':
      return 'contains unknown keys';
    case 'invalid_type':
      return `must be ${issue.expected}`;
    case 'too_small':
      return issue.origin === 'string' ? 'must not be empty' : `must be >= ${issue.minimum}`;
    case 'too_big':
      return `must be <= ${issue.maximum}`;
    case 'not_multiple_of':
      return `must be a multiple of ${issue.divisor}`;
    case 'invalid_format':
      return 'has an invalid format';
    case 'invalid_value':
      return 'must be one of the allowed values';
    case 'custom':
      return issue.params?.uniqueItems ? 'must contain unique items' : 'has an invalid value';
    default:
      return 'has an invalid value';
  }
}

// safeParse collects every issue. A 1 MiB file can contain hundreds of
// thousands of invalid filter items, so diagnose those one at a time.
function validateFilterItems(filters: Record<string, unknown>) {
  for (const [key, field] of Object.entries(configSchema.shape.filters.unwrap().shape)) {
    const items = filters[key];
    if (!Array.isArray(items)) {
      continue;
    }
    const item = field.unwrap().element;
    for (let i = 0; i < items.length; i++) {
      const result = item.safeParse(items[i]);
      if (!result.success) {
        throw new Error(`/filters/${key}/${i} ${describeIssue(result.error.issues[0])}`);
      }
    }
  }
}

export function validateConfig(value: unknown): asserts value is ConfigDocument {
  // Electron IPC also accepts Maps and Dates. Zod would parse them as empty objects.
  if (!isRecord(value)) {
    throw new Error('/ must be a JSON object');
  }
  for (const section of ['settings', 'filters'] as const) {
    if (Object.hasOwn(value, section) && !isRecord(value[section])) {
      throw new Error(`/${section} must be a JSON object`);
    }
  }

  if (!configSchema.validate(value)) {
    parseConfig(value, configSchema);
  }
}

export function parseConfigFile(value: unknown): ConfigDocument {
  return parseConfig(value, configFileSchema);
}

function parseConfig(value: unknown, schema: typeof configSchema | typeof configFileSchema) {
  if (isRecord(value) && isRecord(value.filters)) {
    validateFilterItems(value.filters);
  }
  const result = schema.safeParse(value);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new Error(`/${issue.path.join('/')} ${describeIssue(issue)}`);
  }
  return result.data;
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
    for (const [key, field] of Object.entries(configSchema.shape[section].unwrap().shape)) {
      if (!Object.hasOwn(source, key)) {
        continue;
      }

      const value = source[key];
      if (section === 'filters' && Array.isArray(value)) {
        const items = [...new Set(value)].filter((item) => field.validate([item]));
        if (items.length) {
          fields[key] = items;
        }
      } else if (value !== undefined && field.validate(value)) {
        fields[key] = value;
      }
    }

    if (Object.keys(fields).length) {
      clean[section] = fields;
    }
  }

  return clean;
}
