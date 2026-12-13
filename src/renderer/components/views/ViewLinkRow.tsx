import type { Icon } from '@primer/octicons-react';
import { LinkExternalIcon } from '@primer/octicons-react';
import { Stack } from '@primer/react';

import { cn } from 'cn';

import { Size } from '../../types';

export interface ViewLinkRowProps {
  label: string;
  icon: Icon;
  onOpen: () => void;
  testId: string;
}

/**
 * A view-like row that only opens the equivalent search on the host. Used for
 * archive categories such as Done without issuing a search or rendering rows.
 */
export function ViewLinkRow({ label, icon: Icon, onOpen, testId }: Readonly<ViewLinkRowProps>) {
  return (
    <Stack
      className={cn('group relative pr-1 py-0.5', 'bg-gitify-repository', 'min-h-0 min-w-0')}
      direction="horizontal"
    >
      <button
        className="flex grow min-h-8 min-w-0 items-center gap-1 px-2 py-0.5 text-left"
        data-testid={testId}
        onClick={onOpen}
        title={`${label} on GitHub`}
        type="button"
      >
        <Icon className="shrink-0 text-gitify-icon-muted" size={Size.SMALL} />
        <span className="truncate text-xs font-semibold">{label}</span>
        <LinkExternalIcon className="ml-auto shrink-0" size={Size.SMALL} />
      </button>
    </Stack>
  );
}
