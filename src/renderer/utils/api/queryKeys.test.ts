import type { AccountUUID } from '../../types';

import { issueViewsKeys, pullRequestViewsKeys } from './queryKeys';

describe('renderer/utils/api/queryKeys.ts pullRequestViewsKeys', () => {
  const accountA = 'account-a' as AccountUUID;
  const accountB = 'account-b' as AccountUUID;

  it('keeps the same view for the same account stable', () => {
    expect(pullRequestViewsKeys.list(accountA, 'needs-review')).toEqual(
      pullRequestViewsKeys.list(accountA, 'needs-review'),
    );
  });

  it('separates views for the same account', () => {
    expect(pullRequestViewsKeys.list(accountA, 'needs-review')).not.toEqual(
      pullRequestViewsKeys.list(accountA, 'authored'),
    );
  });

  it('separates the same view across accounts', () => {
    expect(pullRequestViewsKeys.list(accountA, 'needs-review')).not.toEqual(
      pullRequestViewsKeys.list(accountB, 'needs-review'),
    );
  });

  it('nests every key under the shared all key', () => {
    expect(pullRequestViewsKeys.list(accountA, 'done')[0]).toBe(pullRequestViewsKeys.all[0]);
  });
});

describe('renderer/utils/api/queryKeys.ts issueViewsKeys', () => {
  const accountA = 'account-a' as AccountUUID;
  const accountB = 'account-b' as AccountUUID;

  it('separates views and accounts', () => {
    expect(issueViewsKeys.list(accountA, 'assigned')).not.toEqual(
      issueViewsKeys.list(accountA, 'created'),
    );
    expect(issueViewsKeys.list(accountA, 'assigned')).not.toEqual(
      issueViewsKeys.list(accountB, 'assigned'),
    );
  });

  it('nests every key under the shared all key', () => {
    expect(issueViewsKeys.list(accountA, 'done')[0]).toBe(issueViewsKeys.all[0]);
  });
});
