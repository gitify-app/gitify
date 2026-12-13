import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { AlertFillIcon } from '@primer/octicons-react';
import { Button, Spinner, Stack, Text } from '@primer/react';

import { cn } from 'cn';

import type { GitifyError } from '../../types';
import { IconColor } from '../../types';

export interface PullRequestViewStatusProps {
  status: 'loading' | 'empty' | 'error';
  viewLabel: string;
  error?: GitifyError;
  onRetry: () => void;
  /** Optional copy overrides for issue views. */
  loadingMessage?: string;
  emptyMessage?: string;
}

export function PullRequestViewStatus({
  status,
  viewLabel,
  error,
  onRetry,
  loadingMessage,
  emptyMessage,
}: Readonly<PullRequestViewStatusProps>) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  if (status === 'loading') {
    return (
      <Stack
        align="center"
        className="px-3 py-2 text-xs"
        data-testid="pull-request-view-loading"
        direction="horizontal"
        gap="condensed"
      >
        <Spinner size="small" />
        <Text>
          {loadingMessage ??
            t('pull_requests.loading_view', 'Loading {{view}}…', { view: viewLabel })}
        </Text>
      </Stack>
    );
  }

  if (status === 'empty') {
    return (
      <Stack
        className="px-3 py-2 text-xs"
        data-testid="pull-request-view-empty"
        direction="horizontal"
      >
        <Text className="text-gitify-fg-muted">
          {emptyMessage ??
            t('pull_requests.empty_view', 'No pull requests in {{view}}.', { view: viewLabel })}
        </Text>
      </Stack>
    );
  }

  const title = error?.title ?? t('errors.unknown.title', 'Oops! Something went wrong');
  const descriptions = error?.descriptions ?? [];

  return (
    <Stack
      align="start"
      className="px-3 py-2 text-xs"
      data-testid="pull-request-view-error"
      direction="vertical"
      gap="condensed"
    >
      <Stack align="center" direction="horizontal" gap="condensed">
        <AlertFillIcon className={cn(IconColor.RED)} size={12} />
        <Text className="font-semibold">{title}</Text>
      </Stack>

      {descriptions.map((description, index) => (
        <Text className="text-gitify-fg-muted" key={`${index}-${description}`}>
          {description}
        </Text>
      ))}

      <Stack align="center" direction="horizontal" gap="condensed">
        <Button onClick={onRetry} size="small" variant="invisible">
          {t('pull_requests.retry', 'Retry')}
        </Button>

        {error?.actions?.map((action) => (
          <Button
            key={action.label}
            leadingVisual={action.icon}
            onClick={() => navigate(action.route)}
            size="small"
            variant={action.variant}
          >
            {action.label}
          </Button>
        ))}
      </Stack>
    </Stack>
  );
}
