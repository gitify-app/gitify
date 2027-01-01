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

// Matched against the URL's path, which starts with `/api/v3` on GitHub Enterprise Server.
const SUBJECT_PATTERN =
  /^(?:\/api\/v3)?\/repos\/[^/]+\/[^/]+\/(commits\/[\da-f]+|(?:discussions|issues|pulls)\/\d+)$/;
const COMMENT_PATTERN =
  /^(?:\/api\/v3)?\/repos\/[^/]+\/[^/]+\/((?:issues|pulls)\/comments)\/(\d+)$/;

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
 * The anchor may name a deleted comment, because GitHub answers 404 both for that
 * and for a missing `repo` scope. It is kept as the page is the right one either
 * way, and dropping it would lose the comment for every token without the scope.
 *
 * @param notification - The notification to locate.
 * @returns The subject's page, anchored to the latest comment when its anchor is known,
 * or `undefined` when the API URLs do not identify a page (e.g. releases, whose
 * API URL holds an ID that the web URL does not use).
 */
export function deriveWebUrl(notification: RawGitifyNotification): Link | undefined {
  const { url, latestCommentUrl } = notification.subject;

  const subject = matchPath(url, SUBJECT_PATTERN);
  const webUrl = URL.parse(notification.repository.htmlUrl);
  if (!subject || !webUrl) {
    return undefined;
  }

  const [resource, id] = subject[1].split('/');
  const repositoryPath = webUrl.pathname.replace(/\/+$/, '');
  webUrl.pathname = `${repositoryPath}/${SUBJECT_PATHS[resource]}/${id}`;

  const comment = matchPath(latestCommentUrl, COMMENT_PATTERN);
  if (comment) {
    webUrl.hash = `${COMMENT_ANCHORS[comment[1]]}${comment[2]}`;
  }

  return webUrl.href as Link;
}

function matchPath(url: Link | null, pattern: RegExp) {
  return url ? URL.parse(url)?.pathname.match(pattern) : undefined;
}
