const RELEASE_PLEASE_BRANCH_PREFIX = 'release-please--';
const RELEASE_MILESTONE_PREFIX = 'Release ';
const COMMIT_BATCH_SIZE = 50;

export function isReleasePleasePullRequest(pullRequest) {
  return Boolean(
    pullRequest.headRefName && pullRequest.headRefName.startsWith(RELEASE_PLEASE_BRANCH_PREFIX),
  );
}

export function isEligiblePullRequest(pullRequest) {
  return Boolean(
    pullRequest.merged && pullRequest.headRefName && !isReleasePleasePullRequest(pullRequest),
  );
}

export function isReleaseMilestone(milestone) {
  return (
    typeof milestone?.title === 'string' && milestone.title.startsWith(RELEASE_MILESTONE_PREFIX)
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
  let totalCommits = Infinity;
  for (let page = 1; commitShas.length < totalCommits; page += 1) {
    const { data: comparison } = await github.rest.repos.compareCommitsWithBasehead({
      owner,
      repo,
      basehead: `${baseSha}...${headSha}`,
      per_page: 100,
      page,
    });
    if (comparison.status === 'identical') {
      return [];
    }
    if (comparison.status !== 'ahead') {
      throw new Error(`Release base commit ${baseSha} is not an ancestor of ${headSha}`);
    }

    totalCommits = comparison.total_commits;
    const pageShas = comparison.commits.map((commit) => commit.sha);
    if (pageShas.length === 0) {
      break;
    }
    commitShas.push(...pageShas);
  }

  if (commitShas.length < totalCommits) {
    throw new Error(
      `Expected ${totalCommits} commits between ${baseSha} and ${headSha}, received ${commitShas.length}`,
    );
  }

  return [...new Set(commitShas)];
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
        if (pullRequest.merged && pullRequest.headRefName) {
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
  let detached = 0;
  let skipped = 0;
  const failures = [];

  for (const pullRequest of pullRequests) {
    if (isReleasePleasePullRequest(pullRequest)) {
      if (pullRequest.milestone?.number !== milestoneNumber) {
        skipped += 1;
        continue;
      }

      try {
        await github.rest.issues.update({
          owner,
          repo,
          issue_number: pullRequest.number,
          milestone: null,
        });
        detached += 1;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        failures.push(
          new Error(`Pull request #${pullRequest.number}: ${message}`, {
            cause: error,
          }),
        );
      }
      continue;
    }

    if (!isEligiblePullRequest(pullRequest)) {
      skipped += 1;
      continue;
    }

    if (pullRequest.milestone?.number === milestoneNumber) {
      skipped += 1;
      continue;
    }

    // Preserve pull requests that belong to a non-release milestone category.
    if (pullRequest.milestone && !isReleaseMilestone(pullRequest.milestone)) {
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
      `Failed to update ${failures.length} pull request(s) for '${milestoneTitle}'; ${attached} attached, ${detached} detached`,
    );
  }

  return { attached, detached, skipped };
}
