import type { GitifyRepository } from '../../types';

export interface RepositoryGroup<T> {
  repoName: string;
  repository: GitifyRepository;
  items: T[];
}

/**
 * Group view rows by repository while preserving the first-seen repository
 * order and the original row order inside each repository.
 */
export function groupByRepository<T extends { repository: GitifyRepository }>(
  items: readonly T[],
): RepositoryGroup<T>[] {
  const groups = new Map<string, RepositoryGroup<T>>();

  for (const item of items) {
    const repoName = item.repository.fullName;
    const group = groups.get(repoName);

    if (group) {
      group.items.push(item);
    } else {
      groups.set(repoName, { repoName, repository: item.repository, items: [item] });
    }
  }

  return [...groups.values()];
}
