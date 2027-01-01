import { describe, expect, it, vi } from 'vitest';

import {
  isEligiblePullRequest,
  isReleaseMilestone,
  isReleasePleasePullRequest,
  listCommitShasSinceLatestRelease,
  listMergedPullRequests,
  syncReleaseMilestone,
} from './sync-release-milestone.mjs';

const OWNER = 'gitify-app';
const REPO = 'gitify';

function httpError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

describe('pull request and milestone helpers', () => {
  it('identifies release-please pull requests', () => {
    expect(
      isReleasePleasePullRequest({
        headRefName: 'release-please--branches--main--components--gitify',
      }),
    ).toBe(true);
    expect(isReleasePleasePullRequest({ headRefName: 'fix/milestones' })).toBe(false);
    expect(isReleasePleasePullRequest({})).toBe(false);
  });

  it('only treats merged non-release-please pull requests as eligible', () => {
    expect(isEligiblePullRequest({ merged: true, headRefName: 'fix/milestones' })).toBe(true);
    expect(isEligiblePullRequest({ merged: false, headRefName: 'fix/milestones' })).toBe(false);
    expect(
      isEligiblePullRequest({
        merged: true,
        headRefName: 'release-please--branches--main',
      }),
    ).toBe(false);
    expect(isEligiblePullRequest({ merged: true })).toBe(false);
  });

  it('recognizes release milestones', () => {
    expect(isReleaseMilestone({ title: 'Release 8.5.0' })).toBe(true);
    expect(isReleaseMilestone({ title: 'Backlog' })).toBe(false);
    expect(isReleaseMilestone({})).toBe(false);
    expect(isReleaseMilestone(null)).toBe(false);
  });
});

describe('listCommitShasSinceLatestRelease', () => {
  it('falls back to the head commit when there are no releases', async () => {
    const github = {
      rest: {
        repos: {
          getLatestRelease: vi.fn().mockRejectedValue(httpError('Not Found', 404)),
        },
      },
    };

    await expect(
      listCommitShasSinceLatestRelease(github, {
        owner: OWNER,
        repo: REPO,
        headSha: 'head-sha',
      }),
    ).resolves.toEqual(['head-sha']);
  });

  it('rethrows non-404 release lookup errors', async () => {
    const github = {
      rest: {
        repos: {
          getLatestRelease: vi.fn().mockRejectedValue(httpError('Server error', 500)),
        },
      },
    };

    await expect(
      listCommitShasSinceLatestRelease(github, {
        owner: OWNER,
        repo: REPO,
        headSha: 'head-sha',
      }),
    ).rejects.toThrow('Server error');
  });

  it('resolves lightweight tags and paginates the comparison', async () => {
    const compareCommitsWithBasehead = vi
      .fn()
      .mockResolvedValueOnce({
        data: {
          status: 'ahead',
          total_commits: 3,
          commits: [{ sha: 'c1' }, { sha: 'c2' }],
        },
      })
      .mockResolvedValueOnce({
        data: {
          status: 'ahead',
          total_commits: 3,
          commits: [{ sha: 'c1' }, { sha: 'c3' }],
        },
      });
    const github = {
      rest: {
        repos: {
          getLatestRelease: vi.fn().mockResolvedValue({ data: { tag_name: 'v1.0.0' } }),
          compareCommitsWithBasehead,
        },
        git: {
          getRef: vi.fn().mockResolvedValue({
            data: { object: { type: 'commit', sha: 'base-sha' } },
          }),
        },
      },
    };

    await expect(
      listCommitShasSinceLatestRelease(github, {
        owner: OWNER,
        repo: REPO,
        headSha: 'head-sha',
      }),
    ).resolves.toEqual(['c1', 'c2', 'c3']);

    expect(compareCommitsWithBasehead).toHaveBeenNthCalledWith(1, {
      owner: OWNER,
      repo: REPO,
      basehead: 'base-sha...head-sha',
      per_page: 100,
      page: 1,
    });
    expect(compareCommitsWithBasehead).toHaveBeenNthCalledWith(2, {
      owner: OWNER,
      repo: REPO,
      basehead: 'base-sha...head-sha',
      per_page: 100,
      page: 2,
    });
  });

  it('resolves annotated tags', async () => {
    const compareCommitsWithBasehead = vi.fn().mockResolvedValue({
      data: {
        status: 'ahead',
        total_commits: 1,
        commits: [{ sha: 'c1' }],
      },
    });
    const github = {
      rest: {
        repos: {
          getLatestRelease: vi.fn().mockResolvedValue({ data: { tag_name: 'v1.0.0' } }),
          compareCommitsWithBasehead,
        },
        git: {
          getRef: vi.fn().mockResolvedValue({
            data: { object: { type: 'tag', sha: 'tag-sha' } },
          }),
          getTag: vi.fn().mockResolvedValue({
            data: { object: { type: 'commit', sha: 'base-sha' } },
          }),
        },
      },
    };

    await expect(
      listCommitShasSinceLatestRelease(github, {
        owner: OWNER,
        repo: REPO,
        headSha: 'head-sha',
      }),
    ).resolves.toEqual(['c1']);

    expect(github.rest.git.getTag).toHaveBeenCalledWith({
      owner: OWNER,
      repo: REPO,
      tag_sha: 'tag-sha',
    });
    expect(compareCommitsWithBasehead).toHaveBeenCalledWith({
      owner: OWNER,
      repo: REPO,
      basehead: 'base-sha...head-sha',
      per_page: 100,
      page: 1,
    });
  });

  it('rejects unsupported tag object types', async () => {
    const github = {
      rest: {
        repos: {
          getLatestRelease: vi.fn().mockResolvedValue({ data: { tag_name: 'v1.0.0' } }),
        },
        git: {
          getRef: vi.fn().mockResolvedValue({
            data: { object: { type: 'blob', sha: 'blob-sha' } },
          }),
        },
      },
    };

    await expect(
      listCommitShasSinceLatestRelease(github, {
        owner: OWNER,
        repo: REPO,
        headSha: 'head-sha',
      }),
    ).rejects.toThrow('Unsupported release tag object type for v1.0.0');
  });

  it('returns no commits when the tag matches the head commit', async () => {
    const github = {
      rest: {
        repos: {
          getLatestRelease: vi.fn().mockResolvedValue({ data: { tag_name: 'v1.0.0' } }),
          compareCommitsWithBasehead: vi.fn().mockResolvedValue({
            data: { status: 'identical', total_commits: 0, commits: [] },
          }),
        },
        git: {
          getRef: vi.fn().mockResolvedValue({
            data: { object: { type: 'commit', sha: 'head-sha' } },
          }),
        },
      },
    };

    await expect(
      listCommitShasSinceLatestRelease(github, {
        owner: OWNER,
        repo: REPO,
        headSha: 'head-sha',
      }),
    ).resolves.toEqual([]);
  });

  it('rejects when the release commit is not an ancestor of the head commit', async () => {
    const github = {
      rest: {
        repos: {
          getLatestRelease: vi.fn().mockResolvedValue({ data: { tag_name: 'v1.0.0' } }),
          compareCommitsWithBasehead: vi.fn().mockResolvedValue({
            data: { status: 'diverged', total_commits: 2, commits: [] },
          }),
        },
        git: {
          getRef: vi.fn().mockResolvedValue({
            data: { object: { type: 'commit', sha: 'base-sha' } },
          }),
        },
      },
    };

    await expect(
      listCommitShasSinceLatestRelease(github, {
        owner: OWNER,
        repo: REPO,
        headSha: 'head-sha',
      }),
    ).rejects.toThrow('Release base commit base-sha is not an ancestor of head-sha');
  });

  it('rejects incomplete comparison responses', async () => {
    const github = {
      rest: {
        repos: {
          getLatestRelease: vi.fn().mockResolvedValue({ data: { tag_name: 'v1.0.0' } }),
          compareCommitsWithBasehead: vi.fn().mockResolvedValue({
            data: { status: 'ahead', total_commits: 2, commits: [] },
          }),
        },
        git: {
          getRef: vi.fn().mockResolvedValue({
            data: { object: { type: 'commit', sha: 'base-sha' } },
          }),
        },
      },
    };

    await expect(
      listCommitShasSinceLatestRelease(github, {
        owner: OWNER,
        repo: REPO,
        headSha: 'head-sha',
      }),
    ).rejects.toThrow('Expected 2 commits between base-sha and head-sha, received 0');
  });
});

describe('listMergedPullRequests', () => {
  it('batches commits and keeps merged pull requests sorted by number', async () => {
    const github = {
      graphql: vi
        .fn()
        .mockResolvedValueOnce({
          repository: {
            commit_0: {
              associatedPullRequests: {
                nodes: [
                  {
                    number: 10,
                    merged: true,
                    headRefName: 'fix/one',
                    milestone: null,
                  },
                  {
                    number: 11,
                    merged: false,
                    headRefName: 'fix/unmerged',
                    milestone: null,
                  },
                  {
                    number: 12,
                    merged: true,
                    headRefName: 'release-please--branches--main',
                    milestone: { number: 7, title: 'Release 1.1.0' },
                  },
                ],
              },
            },
            commit_1: null,
          },
        })
        .mockResolvedValueOnce({
          repository: {
            commit_0: {
              associatedPullRequests: {
                nodes: [
                  {
                    number: 10,
                    merged: true,
                    headRefName: 'fix/one',
                    milestone: null,
                  },
                ],
              },
            },
          },
        })
        .mockResolvedValueOnce({
          repository: {
            commit_0: {
              associatedPullRequests: {
                nodes: [
                  {
                    number: 9,
                    merged: true,
                    headRefName: 'fix/nine',
                    milestone: null,
                  },
                ],
              },
            },
          },
        }),
    };
    const commitShas = Array.from({ length: 101 }, (_, index) => `sha-${index}`);

    const pullRequests = await listMergedPullRequests(github, {
      owner: OWNER,
      repo: REPO,
      commitShas,
    });

    expect(pullRequests.map((pullRequest) => pullRequest.number)).toEqual([9, 10, 12]);
    expect(github.graphql).toHaveBeenCalledTimes(3);
    expect(github.graphql.mock.calls[0][0]).toContain('commit_49');
    expect(github.graphql.mock.calls[0][0]).not.toContain('commit_50');
    expect(github.graphql.mock.calls[1][0]).toContain('commit_49');
    expect(github.graphql.mock.calls[2][0]).toContain('commit_0');
    expect(github.graphql.mock.calls[2][0]).not.toContain('commit_1:');
  });

  it('returns no pull requests when there are no commits', async () => {
    const github = { graphql: vi.fn() };

    await expect(
      listMergedPullRequests(github, { owner: OWNER, repo: REPO, commitShas: [] }),
    ).resolves.toEqual([]);
    expect(github.graphql).not.toHaveBeenCalled();
  });
});

describe('syncReleaseMilestone', () => {
  function createGithub({ pullRequestNodes, update } = {}) {
    const issuesUpdate = update ?? vi.fn().mockResolvedValue({});
    const github = {
      rest: {
        repos: {
          getLatestRelease: vi.fn().mockResolvedValue({ data: { tag_name: 'v1.0.0' } }),
          compareCommitsWithBasehead: vi.fn().mockResolvedValue({
            data: {
              status: 'ahead',
              total_commits: 3,
              commits: [{ sha: 'c1' }, { sha: 'c2' }, { sha: 'c3' }],
            },
          }),
        },
        git: {
          getRef: vi.fn().mockResolvedValue({
            data: { object: { type: 'commit', sha: 'base-sha' } },
          }),
        },
        issues: {
          update: issuesUpdate,
        },
      },
      graphql: vi.fn().mockResolvedValue({
        repository: {
          commit_0: {
            associatedPullRequests: {
              nodes: pullRequestNodes ?? [],
            },
          },
        },
      }),
    };

    return { github, issuesUpdate };
  }

  it('attaches eligible pull requests, skips protected ones, and detaches release PRs', async () => {
    const { github, issuesUpdate } = createGithub({
      pullRequestNodes: [
        {
          number: 1,
          merged: true,
          headRefName: 'fix/one',
          milestone: null,
        },
        {
          number: 2,
          merged: true,
          headRefName: 'fix/two',
          milestone: { number: 7, title: 'Release 1.1.0' },
        },
        {
          number: 3,
          merged: true,
          headRefName: 'release-please--branches--main',
          milestone: { number: 7, title: 'Release 1.1.0' },
        },
        {
          number: 4,
          merged: true,
          headRefName: 'fix/four',
          milestone: { number: 99, title: 'Backlog' },
        },
        {
          number: 5,
          merged: true,
          headRefName: 'fix/five',
          milestone: { number: 5, title: 'Release 1.0.0' },
        },
      ],
    });

    await expect(
      syncReleaseMilestone(github, {
        owner: OWNER,
        repo: REPO,
        headSha: 'head-sha',
        milestoneNumber: 7,
        milestoneTitle: 'Release 1.1.0',
      }),
    ).resolves.toEqual({ attached: 2, detached: 1, skipped: 2 });

    expect(issuesUpdate).toHaveBeenCalledTimes(3);
    expect(issuesUpdate).toHaveBeenNthCalledWith(1, {
      owner: OWNER,
      repo: REPO,
      issue_number: 1,
      milestone: 7,
    });
    expect(issuesUpdate).toHaveBeenNthCalledWith(2, {
      owner: OWNER,
      repo: REPO,
      issue_number: 3,
      milestone: null,
    });
    expect(issuesUpdate).toHaveBeenNthCalledWith(3, {
      owner: OWNER,
      repo: REPO,
      issue_number: 5,
      milestone: 7,
    });
  });

  it('aggregates update failures after applying successful changes', async () => {
    const updateError = httpError('Boom', 500);
    const update = vi.fn().mockRejectedValueOnce(updateError).mockResolvedValueOnce({});
    const { github } = createGithub({
      pullRequestNodes: [
        {
          number: 1,
          merged: true,
          headRefName: 'fix/one',
          milestone: null,
        },
        {
          number: 2,
          merged: true,
          headRefName: 'fix/two',
          milestone: null,
        },
      ],
      update,
    });

    const error = await syncReleaseMilestone(github, {
      owner: OWNER,
      repo: REPO,
      headSha: 'head-sha',
      milestoneNumber: 7,
      milestoneTitle: 'Release 1.1.0',
    }).catch((caught) => caught);

    expect(error).toBeInstanceOf(AggregateError);
    expect(error.message).toBe(
      "Failed to update 1 pull request(s) for 'Release 1.1.0'; 1 attached, 0 detached",
    );
    expect(error.errors).toHaveLength(1);
    expect(error.errors[0].message).toBe('Pull request #1: Boom');
    expect(error.errors[0].cause).toBe(updateError);
    expect(update).toHaveBeenCalledTimes(2);
  });
});
