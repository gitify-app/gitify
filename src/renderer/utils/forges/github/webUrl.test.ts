import { mockPartialGitifyNotification } from '../../../__mocks__/notifications-mocks';

import type { Link } from '../../../types';

import { deriveWebUrl } from './webUrl';

const API = 'https://api.github.com/repos/octo/private';
const WEB = 'https://github.com/octo/private';

function derive(url: string | null, latestCommentUrl: string | null = null, htmlUrl = WEB) {
  return deriveWebUrl(
    mockPartialGitifyNotification(
      { url: url as Link | null, latestCommentUrl: latestCommentUrl as Link | null },
      { htmlUrl: htmlUrl as Link },
    ),
  );
}

describe('renderer/utils/forges/github/webUrl.ts', () => {
  it.each([
    ['pulls/123', 'pull/123'],
    ['issues/123', 'issues/123'],
    ['discussions/123', 'discussions/123'],
    ['commits/d2a86d80e3d2', 'commit/d2a86d80e3d2'],
  ])('derives the subject page from %s', (apiPath, webPath) => {
    expect(derive(`${API}/${apiPath}`)).toBe(`${WEB}/${webPath}`);
  });

  it.each([
    ['issues/123', 'issues/comments/456', 'issues/123#issuecomment-456'],
    ['pulls/123', 'issues/comments/456', 'pull/123#issuecomment-456'],
    ['pulls/123', 'pulls/comments/456', 'pull/123#discussion_r456'],
  ])('anchors %s to the latest comment %s', (apiPath, commentPath, webPath) => {
    expect(derive(`${API}/${apiPath}`, `${API}/${commentPath}`)).toBe(`${WEB}/${webPath}`);
  });

  it('omits the anchor for commit comments, whose format cannot be told from the URL', () => {
    expect(derive(`${API}/commits/abc123`, `${API}/comments/456`)).toBe(`${WEB}/commit/abc123`);
  });

  it('omits the anchor when the latest comment URL is the subject itself', () => {
    expect(derive(`${API}/pulls/123`, `${API}/pulls/123`)).toBe(`${WEB}/pull/123`);
  });

  it.each([
    ['https://ghes.example.com/api/v3/repos/octo/private', 'https://ghes.example.com/octo/private'],
    ['https://api.tenant.ghe.com/repos/octo/private', 'https://tenant.ghe.com/octo/private'],
  ])('uses the repository host for %s', (api, web) => {
    expect(derive(`${api}/pulls/123`, `${api}/issues/comments/456`, web)).toBe(
      `${web}/pull/123#issuecomment-456`,
    );
  });

  it('ignores a query string on the API URL', () => {
    expect(derive(`${API}/pulls/123?page=1`)).toBe(`${WEB}/pull/123`);
  });

  it('ignores a trailing slash on the repository URL', () => {
    expect(derive(`${API}/pulls/123`, null, `${WEB}/`)).toBe(`${WEB}/pull/123`);
  });

  it('returns undefined when the repository URL cannot be parsed', () => {
    expect(derive(`${API}/pulls/123`, null, '')).toBeUndefined();
  });

  it.each([
    null,
    'not a url',
    `${API}/releases/789`,
    `${API}/issues`,
    `${API}/issues/123abc`,
    `${API}/commits/main`,
    'https://example.com/?next=/repos/octo/private/issues/123',
    'https://example.com/other/repos/octo/private/issues/123',
    API,
  ])('returns undefined when %s does not identify a page', (url) => {
    expect(derive(url, `${API}/issues/comments/456`)).toBeUndefined();
  });
});
