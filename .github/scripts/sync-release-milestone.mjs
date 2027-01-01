const RELEASE_PLEASE_BRANCH_PREFIX = 'release-please--';
const COMMIT_BATCH_SIZE = 50;

export function isEligiblePullRequest(pullRequest) {
  return Boolean(
    pullRequest.merged &&
    pullRequest.headRefName &&
    !pullRequest.headRefName.startsWith(RELEASE_PLEASE_BRANCH_PREFIX),
  );
}

async function resolveTagCommitSha(github, { owner, repo, tag }) {
  const { data: ref } = await github.rest.git.getRef({
    owner,
    repo,
    ref: `tags/${tag}`,
  });
  if (ref.object.type === 'commit') {
    return ref.object.sha;
  }
  if (ref.object.type === 'tag') {
    const { data: annotatedTag } = await github.rest.git.getTag({
      owner,
      repo,
      tag_sha: ref.object.sha,
    });
    if (annotatedTag.object.type === 'commit') {
      return annotatedTag.object.sha;
    }
  }
  throw new Error(`Unsupported release tag object type for ${tag}`);
}

export async function listCommitShasSinceLatestRelease(github, { owner, repo, headSha }) {
  let release;
  try {
    const response = await github.rest.repos.getLatestRelease({ owner, repo });
    release = response.data;
  } catch (error) {
    if (error.status !== 404) {
      throw error;
    }
    return [headSha];
  }

  const baseSha = await resolveTagCommitSha(github, {
    owner,
    repo,
    tag: release.tag_name,
  });

  const commitShas = [];
  for (let page = 1; ; page += 1) {
    const { data: commits } = await github.rest.repos.listCommits({
      owner,
      repo,
      sha: headSha,
      per_page: 100,
      page,
    });
    if (commits.length === 0) {
      break;
    }

    let foundBase = false;
    for (const commit of commits) {
      if (commit.sha === baseSha) {
        foundBase = true;
        break;
      }
      commitShas.push(commit.sha);
    }
    if (foundBase) {
      return [...new Set(commitShas)];
    }
    if (commits.length < 100) {
      break;
    }
  }

  throw new Error(`Release base commit ${baseSha} is not an ancestor of ${headSha}`);
}

export async function listMergedPullRequests(github, { owner, repo, commitShas }) {
  const pullRequests = new Map();

  for (let start = 0; start < commitShas.length; start += COMMIT_BATCH_SIZE) {
    const batch = commitShas.slice(start, start + COMMIT_BATCH_SIZE);
    const fields = batch
      .map(
        (sha, index) =>
          `commit_${index}: object(oid: ${JSON.stringify(sha)}) { ... on Commit { associatedPullRequests(first: 5) { nodes { number merged headRefName milestone { number title } } } } }`,
      )
      .join('\n');
    const response = await github.graphql(
      `query($owner: String!, $repo: String!) { repository(owner: $owner, name: $repo) { ${fields} } }`,
      { owner, repo },
    );

    for (let index = 0; index < batch.length; index += 1) {
      const nodes = response.repository[`commit_${index}`]?.associatedPullRequests?.nodes ?? [];
      for (const pullRequest of nodes) {
        if (isEligiblePullRequest(pullRequest)) {
          pullRequests.set(pullRequest.number, pullRequest);
        }
      }
    }
  }

  return [...pullRequests.values()].sort((a, b) => a.number - b.number);
}

export async function syncReleaseMilestone(
  github,
  { owner, repo, headSha, milestoneNumber, milestoneTitle },
) {
  const commitShas = await listCommitShasSinceLatestRelease(github, {
    owner,
    repo,
    headSha,
  });
  const pullRequests = await listMergedPullRequests(github, {
    owner,
    repo,
    commitShas,
  });

  let attached = 0;
  let skipped = 0;
  const failures = [];

  for (const pullRequest of pullRequests) {
    if (pullRequest.milestone?.number === milestoneNumber) {
      skipped += 1;
      continue;
    }

    try {
      await github.rest.issues.update({
        owner,
        repo,
        issue_number: pullRequest.number,
        milestone: milestoneNumber,
      });
      attached += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      failures.push(
        new Error(`Pull request #${pullRequest.number}: ${message}`, {
          cause: error,
        }),
      );
    }
  }

  if (failures.length > 0) {
    throw new AggregateError(
      failures,
      `Failed to attach ${failures.length} pull request(s) to '${milestoneTitle}'; ${attached} succeeded`,
    );
  }

  return { attached, skipped };
}
