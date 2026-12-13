import { isUnsupportedPullRequestViewQuery, toPullRequestViewError } from './errors';

describe('renderer/utils/pullRequests/errors.ts', () => {
  it.each([
    ['API rate limit exceeded', 'RATE_LIMITED'],
    ['You have exceeded a secondary rate limit', 'RATE_LIMITED'],
    ['Bad credentials', 'BAD_CREDENTIALS'],
    ['Resource not accessible by integration', 'ACTION_FORBIDDEN'],
    ['Your token is missing the required scope', 'MISSING_SCOPES'],
  ])('maps %s to %s', (message, expectedType) => {
    expect(toPullRequestViewError(new Error(message)).type).toBe(expectedType);
  });

  it('falls back to the shared classifier for an unclassified error', () => {
    expect(toPullRequestViewError(new Error('Something unexpected')).type).toBe('UNKNOWN');
  });

  it.each([
    'Unknown issue status. Use an exact status name or category key.',
    'Unknown qualifier: team-review-requested-user',
    'Unsupported search qualifier',
    'Invalid search query',
  ])('recognises an unsupported expression: %s', (message) => {
    expect(isUnsupportedPullRequestViewQuery(new Error(message))).toBe(true);
  });

  it('does not treat an ordinary failure as an unsupported expression', () => {
    expect(isUnsupportedPullRequestViewQuery(new Error('API rate limit exceeded'))).toBe(false);
  });
});
