import { memo, type ReactNode, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type { Icon } from '@primer/octicons-react';
import { Stack, Text } from '@primer/react';

import { useNotifications } from '../../hooks/useNotifications';
import { type FiltersState, useFiltersStore, useSettingsStore } from '../../stores';

import { SectionHeading } from '../primitives/SectionHeading';

import type { Filter } from '../../utils/notifications/filters';
import { FilterCheckbox } from './FilterCheckbox';
import { RequiresDetailedNotificationWarning } from './RequiresDetailedNotificationsWarning';

export interface FilterSectionProps<K extends keyof FiltersState> {
  id: string;
  title: string;
  icon: Icon;
  filter: Filter<FiltersState[K][number]>;
  filterSetting: K;
  tooltip?: ReactNode;
  layout?: 'horizontal' | 'vertical';
}

function FilterSectionComponent<K extends keyof FiltersState>({
  id,
  title,
  icon,
  filter,
  filterSetting,
  tooltip,
  layout = 'vertical',
}: Readonly<FilterSectionProps<K>>) {
  const { i18n } = useTranslation();
  const { notifications } = useNotifications();
  const updateFilter = useFiltersStore((s) => s.updateFilter);

  const detailedNotifications = useSettingsStore((s) => s.detailedNotifications);

  // Subscribe to the specific filter state so component re-renders when filters change
  useFiltersStore((s) => s[filterSetting]);

  // Memoize filter counts to avoid recalculating on every render
  const filterCounts = useMemo(() => {
    const counts = new Map<FiltersState[K][number], number>();
    for (const type of Object.keys(filter.FILTER_TYPES) as FiltersState[K][number][]) {
      counts.set(type, filter.getFilterCount(notifications, type));
    }
    return counts;
  }, [notifications, filter]);

  const filterTypes = Object.keys(filter.FILTER_TYPES) as FiltersState[K][number][];
  const orderedFilterTypes = filter.preserveFilterOrder
    ? filterTypes
    : [...filterTypes].sort((a, b) => {
        // Always pin the catch-all 'other' option to the end of the list.
        if ((a as string) === 'other') {
          return 1;
        }
        if ((b as string) === 'other') {
          return -1;
        }
        return filter
          .getTypeDetails(a)
          .title.toLowerCase()
          .localeCompare(filter.getTypeDetails(b).title.toLowerCase(), i18n.language);
      });

  return (
    <fieldset id={id}>
      <SectionHeading
        as="legend"
        icon={icon}
        tooltip={
          tooltip && (
            <>
              {tooltip}
              {filter.requiresDetailsNotifications && <RequiresDetailedNotificationWarning />}
            </>
          )
        }
      >
        {title}
      </SectionHeading>

      <Stack direction={layout} gap={layout === 'horizontal' ? 'normal' : 'condensed'}>
        {orderedFilterTypes.map((type) => {
          const typeDetails = filter.getTypeDetails(type);
          const typeTitle = typeDetails.title;
          const typeDescription = typeDetails.description;
          const isChecked = filter.isFilterSet(type);
          const count = filterCounts.get(type) ?? 0;

          return (
            <FilterCheckbox
              checked={isChecked}
              counter={count}
              disabled={filter.requiresDetailsNotifications && !detailedNotifications}
              key={type as string}
              label={typeTitle}
              name={`${filterSetting}-${String(type)}`}
              onChange={() => updateFilter(filterSetting, type, !isChecked)}
              tooltip={typeDescription ? <Text>{typeDescription}</Text> : null}
            />
          );
        })}
      </Stack>
    </fieldset>
  );
}

// Memoize the component to prevent unnecessary re-renders
export const FilterSection = memo(FilterSectionComponent) as typeof FilterSectionComponent;
