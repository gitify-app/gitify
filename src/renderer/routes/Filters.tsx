import { useTranslation } from 'react-i18next';

import { FilterIcon, FilterRemoveIcon } from '@primer/octicons-react';
import { Button, Stack, Tooltip } from '@primer/react';

import { useAccountsStore, useFiltersStore } from '../stores';
import { useConfigurationStore } from '../stores/configuration';

import { AccountFilter } from '../components/filters/AccountFilter';
import { IssueStatusFilter } from '../components/filters/IssueStatusFilter';
import { ReasonFilter } from '../components/filters/ReasonFilter';
import { ReviewRequestTypeFilter } from '../components/filters/ReviewRequestTypeFilter';
import { SearchFilter } from '../components/filters/SearchFilter';
import { StateFilter } from '../components/filters/StateFilter';
import { SubjectTypeFilter } from '../components/filters/SubjectTypeFilter';
import { UserTypeFilter } from '../components/filters/UserTypeFilter';
import { Contents } from '../components/layout/Contents';
import { Page } from '../components/layout/Page';
import { Footer } from '../components/primitives/Footer';
import { Header } from '../components/primitives/Header';
import { ConfigurationNotice } from '../components/settings/ConfigurationSettings';

export function FiltersRoute() {
  const { t } = useTranslation();
  const readOnly = useConfigurationStore((s) => s.snapshot?.readOnly);
  const clearFilters = useFiltersStore((s) => s.reset);

  const hasMultipleAccounts = useAccountsStore((s) => s.hasMultipleAccounts());

  const clearButton = (
    <Button disabled={readOnly} leadingVisual={FilterRemoveIcon} onClick={clearFilters}>
      {t('filters.clear_filters', 'Clear filters')}
    </Button>
  );

  return (
    <Page testId="filters">
      <Header fetchOnBack icon={FilterIcon}>
        {t('filters.title', 'Filters')}
      </Header>

      <Contents paddingBottom scrollFade>
        <Stack direction="vertical" gap="spacious">
          <ConfigurationNotice />
          {hasMultipleAccounts && <AccountFilter />}
          <fieldset className="contents" disabled={readOnly}>
            <SearchFilter />
            <UserTypeFilter />
            <SubjectTypeFilter />
            <StateFilter />
            <IssueStatusFilter />
            <ReviewRequestTypeFilter />
            <ReasonFilter />
          </fieldset>
        </Stack>
      </Contents>

      <Footer justify="end">
        {readOnly ? (
          clearButton
        ) : (
          <Tooltip direction="n" text={t('filters.clear_all_tooltip', 'Clear all filters')}>
            {clearButton}
          </Tooltip>
        )}
      </Footer>
    </Page>
  );
}
