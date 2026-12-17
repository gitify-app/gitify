import type { z } from 'zod';

import { configSchema } from '../../shared/configSchema';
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
    default:
      return 'has an invalid value';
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

  const result = configSchema.safeParse(value);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new Error(`/${issue.path.join('/')} ${describeIssue(issue)}`);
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
    for (const [key, field] of Object.entries(configSchema.shape[section].unwrap().shape)) {
      if (!Object.hasOwn(source, key)) {
        continue;
      }

      const value = source[key];
      if (section === 'filters' && Array.isArray(value)) {
        const items = [...new Set(value)].filter((item) => field.safeParse([item]).success);
        if (items.length) {
          fields[key] = items;
        }
      } else if (value !== undefined && field.safeParse(value).success) {
        fields[key] = value;
      }
    }

    if (Object.keys(fields).length) {
      clean[section] = fields;
    }
  }

  return clean;
}
