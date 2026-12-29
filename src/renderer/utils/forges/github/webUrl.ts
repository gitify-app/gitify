import type { Link, RawGitifyNotification } from '../../../types';

/** API resource to web path segment, for resources addressed the same way in both. */
const SUBJECT_PATHS: Record<string, string> = {
  commits: 'commit',
  discussions: 'discussions',
  issues: 'issues',
  pulls: 'pull',
};

/**
 * API comment resource to the anchor prefix GitHub renders on the parent page.
 *
 * Commit comments are left out: their anchor differs between inline and
 * whole-commit comments, which the API URL does not distinguish.
 */
const COMMENT_ANCHORS: Record<string, string> = {
  'issues/comments': 'issuecomment-',
  'pulls/comments': 'discussion_r',
};

const SUBJECT_PATTERN = /\/repos\/[^/]+\/[^/]+\/(commits|discussions|issues|pulls)\/([\da-f]+)$/;
const COMMENT_PATTERN = /\/repos\/[^/]+\/[^/]+\/((?:issues|pulls)\/comments)\/(\d+)$/;

/**
 * Derive the web page for a notification from the API URLs it already carries.
 *
 * Makes no request, so it works for private repositories when the token lacks
 * the `repo` scope. Paths are appended to the repository's own web URL, which
 * keeps the result correct on GitHub Enterprise hosts.
 *
 * GitHub advises against parsing its URLs, so prefer an `html_url` from the API
 * and use this only when none can be read. Unrecognised URLs are never guessed at.
 *
 * @param notification - The notification to locate.
 * @returns The subject's page, anchored to the latest comment when its anchor is known,
 * or `undefined` when the API URLs do not identify a page (e.g. releases, whose
 * API URL holds an ID that the web URL does not use).
 */
export function deriveWebUrl(notification: RawGitifyNotification): Link | undefined {
  const { url, latestCommentUrl } = notification.subject;

  const subject = url?.match(SUBJECT_PATTERN);
  if (!subject) {
    return undefined;
  }

  const webUrl = new URL(notification.repository.htmlUrl);
  webUrl.pathname += `/${SUBJECT_PATHS[subject[1]]}/${subject[2]}`;

  const comment = latestCommentUrl?.match(COMMENT_PATTERN);
  if (comment) {
    webUrl.hash = `${COMMENT_ANCHORS[comment[1]]}${comment[2]}`;
  }

  return webUrl.href as Link;
}
