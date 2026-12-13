import { useTranslation } from 'react-i18next';

import { LinkExternalIcon } from '@primer/octicons-react';
import { Button, Stack, Text } from '@primer/react';

export interface PullRequestViewMoreProps {
  visibleCount: number;
  totalCount: number;
  onOpenSearch: () => void;
}

export function PullRequestViewMore({
  visibleCount,
  totalCount,
  onOpenSearch,
}: Readonly<PullRequestViewMoreProps>) {
  const { t } = useTranslation();

  return (
    <Stack
      align="center"
      className="px-3 py-2 text-xs"
      data-testid="pull-request-view-more"
      direction="horizontal"
      gap="condensed"
      justify="space-between"
    >
      <Text className="text-gitify-fg-muted">
        {t('pull_requests.showing_first', 'Showing first {{visible}} of {{total}}', {
          visible: visibleCount,
          total: totalCount,
        })}
      </Text>
      <Button
        leadingVisual={LinkExternalIcon}
        onClick={onOpenSearch}
        size="small"
        variant="invisible"
      >
        {t('pull_requests.open_on_github', 'Open on GitHub')}
      </Button>
    </Stack>
  );
}
