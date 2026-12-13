import { useTranslation } from 'react-i18next';

import type { PullRequestViewGroup } from '../../utils/forges/types';

import { getPullRequestViewGroupLabel } from './presentation';

export interface PullRequestViewGroupHeaderProps {
  group: PullRequestViewGroup;
}

export function PullRequestViewGroupHeader({ group }: Readonly<PullRequestViewGroupHeaderProps>) {
  const { t } = useTranslation();

  return (
    <div className="px-2 pb-1 pt-3 text-xs font-semibold uppercase text-gitify-fg-muted">
      {getPullRequestViewGroupLabel(group, t)}
    </div>
  );
}
