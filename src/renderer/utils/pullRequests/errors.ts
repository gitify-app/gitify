import type { GitifyError } from '../../types';

import { determineFailureType } from '../api/errors';
import { getErrorDetails } from '../core/errors';
import { toError } from '../core/logger';

/**
 * Whether a search failure means the host does not understand one of the
 * pre-defined expressions. Such a section is omitted rather than rendered as
 * an empty or failed view.
 */
const UNSUPPORTED_QUERY_PATTERNS = [
  /unknown (?:issue )?status/i,
  /unknown qualifier/i,
  /unsupported (?:search )?qualifier/i,
  /invalid search/i,
];

export function isUnsupportedPullRequestViewQuery(error: unknown): boolean {
  const message = toError(error).message;
  return UNSUPPORTED_QUERY_PATTERNS.some((pattern) => pattern.test(message));
}

/**
 * Map a pull request search failure to the section-level Gitify error.
 *
 * GraphQL search errors arrive as plain `Error` instances from the request
 * helper, so `determineFailureType` cannot classify rate limits or scope
 * problems by error type alone. Inspect the message first, then defer to the
 * shared mapper.
 */
export function toPullRequestViewError(error: unknown): GitifyError {
  const err = toError(error);
  const message = err.message.toLowerCase();

  if (message.includes('rate limit') || message.includes('secondary rate limit')) {
    return getErrorDetails('RATE_LIMITED');
  }

  if (message.includes('bad credentials')) {
    return getErrorDetails('BAD_CREDENTIALS');
  }

  if (
    message.includes('resource not accessible') ||
    message.includes('not accessible by integration')
  ) {
    return getErrorDetails('ACTION_FORBIDDEN');
  }

  if (message.includes('scope') && (message.includes('missing') || message.includes('required'))) {
    return getErrorDetails('MISSING_SCOPES');
  }

  const mapped = determineFailureType(err);
  return {
    ...mapped,
    descriptions: [
      ...mapped.descriptions,
      err.message.length > 300 ? `${err.message.slice(0, 300)}…` : err.message,
    ],
  };
}
