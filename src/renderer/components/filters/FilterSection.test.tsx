import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { MarkGithubIcon } from '@primer/octicons-react';

import { renderWithProviders } from '../../__helpers__/test-utils';
import {
  mockMultipleAccountNotifications,
  mockPartialGitifyNotification,
} from '../../__mocks__/notifications-mocks';
import { mockSettings } from '../../__mocks__/state-mocks';

import { useFiltersStore } from '../../stores';

import i18n from '../../i18n';
import { issueStatusFilter, stateFilter } from '../../utils/notifications/filters';
import { FilterSection } from './FilterSection';

describe('renderer/components/filters/FilterSection.tsx', () => {
  const mockFilter = stateFilter;
  const mockFilterSetting = 'states';

  let updateFilterSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    updateFilterSpy = vi.spyOn(useFiltersStore.getState(), 'updateFilter');
  });

  describe('rendering', () => {
    it('with detailed notifications enabled', () => {
      renderWithProviders(
        <FilterSection
          filter={{
            ...mockFilter,
            requiresDetailsNotifications: true,
          }}
          filterSetting={mockFilterSetting}
          icon={MarkGithubIcon}
          id={'FilterSectionTest'}
          title={'FilterSectionTitle'}
        />,
        {
          settings: {
            ...mockSettings,
            detailedNotifications: true,
          },
          notifications: mockMultipleAccountNotifications,
        },
      );

      expect(screen.getByRole('heading', { name: 'FilterSectionTitle' })).toBeInTheDocument();
      for (const checkbox of screen.getAllByRole('checkbox')) {
        expect(checkbox).toBeEnabled();
      }
    });

    it('with detailed notifications disabled', () => {
      renderWithProviders(
        <FilterSection
          filter={{
            ...mockFilter,
            requiresDetailsNotifications: true,
          }}
          filterSetting={mockFilterSetting}
          icon={MarkGithubIcon}
          id={'FilterSectionTest'}
          title={'FilterSectionTitle'}
        />,
        {
          settings: {
            ...mockSettings,
            detailedNotifications: false,
          },
          notifications: mockMultipleAccountNotifications,
        },
      );

      expect(screen.getByRole('heading', { name: 'FilterSectionTitle' })).toBeInTheDocument();
      for (const checkbox of screen.getAllByRole('checkbox')) {
        expect(checkbox).toBeDisabled();
      }
    });
  });

  it('can toggle filter value - none already set', async () => {
    await act(async () => {
      renderWithProviders(
        <FilterSection
          filter={mockFilter}
          filterSetting={mockFilterSetting}
          icon={MarkGithubIcon}
          id={'FilterSectionTest'}
          title={'FilterSectionTitle'}
        />,
        {
          settings: mockSettings,
        },
      );
    });

    await userEvent.click(screen.getByLabelText('Open'));

    expect(updateFilterSpy).toHaveBeenCalledWith(mockFilterSetting, 'open', true);
  });

  it('can toggle filter value - some filters already set', async () => {
    await act(async () => {
      renderWithProviders(
        <FilterSection
          filter={mockFilter}
          filterSetting={mockFilterSetting}
          icon={MarkGithubIcon}
          id={'FilterSectionTest'}
          title={'FilterSectionTitle'}
        />,
        {
          settings: mockSettings,
          filters: {
            states: ['open'],
          },
        },
      );
    });

    await userEvent.click(screen.getByLabelText('Closed'));

    expect(updateFilterSpy).toHaveBeenCalledWith(mockFilterSetting, 'closed', true);
  });

  it('counts notifications from the currently filtered list', () => {
    const filteredNotifications = [
      mockPartialGitifyNotification({ state: 'OPEN' }),
      mockPartialGitifyNotification({ state: 'CLOSED' }),
      mockPartialGitifyNotification({ state: 'MERGED' }),
    ].map((notification) => ({
      account: notification.account,
      notifications: [notification],
      error: null,
    }));

    renderWithProviders(
      <FilterSection
        filter={mockFilter}
        filterSetting={mockFilterSetting}
        icon={MarkGithubIcon}
        id={'FilterSectionTest'}
        title={'FilterSectionTitle'}
      />,
      {
        settings: {
          ...mockSettings,
          detailedNotifications: true,
        },
        notifications: filteredNotifications,
      },
    );

    const counters = getCounterValues();
    expect(counters.reduce((sum, value) => sum + value, 0)).toBe(3);
  });

  it('rescales counts when a filter in another section is toggled', () => {
    renderWithProviders(
      <FilterSection
        filter={mockFilter}
        filterSetting={mockFilterSetting}
        icon={MarkGithubIcon}
        id={'FilterSectionTest'}
        title={'FilterSectionTitle'}
      />,
      {
        settings: {
          ...mockSettings,
          detailedNotifications: true,
        },
        notifications: [
          mockPartialGitifyNotification({ state: 'OPEN' }),
          mockPartialGitifyNotification({ state: 'CLOSED' }),
          mockPartialGitifyNotification({ state: 'MERGED' }),
        ].map((notification) => ({
          account: notification.account,
          notifications: [notification],
          error: null,
        })),
      },
    );

    const before = getCounterValues();
    expect(before.reduce((sum, value) => sum + value, 0)).toBe(3);

    act(() => {
      useFiltersStore.getState().updateFilter('reasons', 'mention', true);
    });

    const after = getCounterValues();
    expect(after).toEqual(before);
  });

  it('preserves declared order for filters that opt in', () => {
    renderWithProviders(
      <FilterSection
        filter={issueStatusFilter}
        filterSetting="issueStatuses"
        icon={MarkGithubIcon}
        id={'FilterSectionTest'}
        title={'FilterSectionTitle'}
      />,
      {
        settings: {
          ...mockSettings,
          detailedNotifications: true,
        },
      },
    );

    expect(
      screen.getAllByRole('checkbox').map((checkbox) => checkbox.getAttribute('name')),
    ).toEqual([
      'issueStatuses-backlog',
      'issueStatuses-todo',
      'issueStatuses-in_progress',
      'issueStatuses-in_review',
      'issueStatuses-done',
      'issueStatuses-not_planned',
      'issueStatuses-duplicate',
      'issueStatuses-other',
    ]);
  });

  function getCounterValues(): number[] {
    return Array.from(document.querySelectorAll('span.text-gitify-counter-text')).map((el) =>
      Number.parseInt(el.textContent ?? '0', 10),
    );
  }

  it('keeps filter identities and sorts translated labels with other last', async () => {
    renderWithProviders(
      <FilterSection
        filter={stateFilter}
        filterSetting="states"
        icon={MarkGithubIcon}
        id="states"
        title="State"
      />,
    );
    const names = () =>
      screen.getAllByRole('checkbox').map((element) => element.getAttribute('name'));
    const englishOrder = names();
    expect(englishOrder).toEqual([
      'states-closed',
      'states-draft',
      'states-merged',
      'states-open',
      'states-other',
    ]);
    await act(async () => {
      await i18n.changeLanguage('zh-Hans');
    });
    expect(names()).toEqual([
      'states-closed',
      'states-merged',
      'states-open',
      'states-draft',
      'states-other',
    ]);
  });
});
