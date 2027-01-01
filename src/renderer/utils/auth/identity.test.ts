import { mockGitHubCloudAccount } from '../../__mocks__/account-mocks';

import type { Hostname } from '../../types';

import { getAccountUUID, isValidHostname, normalizeSite } from './identity';

describe('renderer/utils/auth/identity.ts', () => {
  describe('isValidHostname', () => {
    it('validates hostname - github cloud', () => {
      expect(isValidHostname('github.com' as Hostname)).toBeTruthy();
    });

    it('validates hostname - github enterprise server', () => {
      expect(isValidHostname('github.gitify.io' as Hostname)).toBeTruthy();
    });

    it('invalidates hostname - empty', () => {
      expect(isValidHostname('' as Hostname)).toBeFalsy();
    });

    it('invalidates hostname - invalid', () => {
      expect(isValidHostname('github' as Hostname)).toBeFalsy();
    });
  });

  describe('normalizeSite', () => {
    it.each([
      ['a bare hostname', 'your-domain.atlassian.net'],
      ['surrounding whitespace', '  your-domain.atlassian.net \n'],
      ['a protocol', 'https://your-domain.atlassian.net'],
      ['an insecure protocol', 'http://your-domain.atlassian.net'],
      ['an uppercase protocol and hostname', 'HTTPS://Your-Domain.Atlassian.NET'],
      ['a path', 'https://your-domain.atlassian.net/jira/your-work?foo=bar#top'],
      ['a query on the root URL', 'https://your-domain.atlassian.net?foo=bar'],
      ['a hash on the root URL', 'https://your-domain.atlassian.net#top'],
    ])('reduces %s to the hostname', (_, value) => {
      expect(normalizeSite(value)).toBe('your-domain.atlassian.net');
    });

    it.each(['', '   '])('returns an empty string for empty input "%s"', (value) => {
      expect(normalizeSite(value)).toBe('');
    });

    it('leaves an invalid value for validation to reject', () => {
      expect(normalizeSite('Not A Site')).toBe('not a site');
    });
  });

  describe('getAccountUUID', () => {
    it('validates account uuid', () => {
      expect(getAccountUUID(mockGitHubCloudAccount)).toBe(
        'Z2l0aHViLmNvbS0xMjM0NTY3ODktUGVyc29uYWwgQWNjZXNzIFRva2Vu',
      );
    });
  });
});
