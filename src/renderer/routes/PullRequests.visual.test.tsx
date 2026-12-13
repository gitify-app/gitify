import { waitFor } from '@testing-library/react';

import { page } from 'vite-plus/test/browser';

import { renderRoute } from '../__helpers__/visual-utils';
import { mockGitHubCloudAccount } from '../__mocks__/account-mocks';
import {
  buildMockPullRequestViewAccountState,
  buildMockPullRequestViewSections,
  buildMockPullRequestViewsState,
} from '../__mocks__/pull-request-view-mocks';

import { DesignLanguage, Theme } from '../types';

import { getErrorDetails } from '../utils/core/errors';
import { InboxRoute, PullRequestsRoute } from './PullRequests';

const THEME_VARIANTS = [
  { designLanguage: DesignLanguage.CLASSIC, theme: Theme.LIGHT },
  { designLanguage: DesignLanguage.CLASSIC, theme: Theme.DARK },
  { designLanguage: DesignLanguage.GLASS, theme: Theme.LIGHT },
  { designLanguage: DesignLanguage.GLASS, theme: Theme.DARK },
] as const;

const PAGES = [
  { name: 'inbox', element: <InboxRoute />, path: '/inbox', readyText: 'Needs your review' },
  {
    name: 'pull-requests',
    element: <PullRequestsRoute />,
    path: '/pull-requests',
    readyText: 'Authored by me',
  },
] as const;

function emptySections() {
  return buildMockPullRequestViewSections().map((section) => ({
    ...section,
    items: [],
    totalCount: 0,
  }));
}

const STATES = [
  {
    name: 'loaded',
    prepare: () => buildMockPullRequestViewsState(),
  },
  {
    name: 'empty',
    prepare: () => buildMockPullRequestViewsState({ sections: emptySections() }),
  },
  {
    name: 'error',
    prepare: () => {
      const sections = buildMockPullRequestViewSections().map((section) =>
        section.definition.id === 'needs-review'
          ? {
              ...section,
              error: getErrorDetails('RATE_LIMITED'),
              items: [],
              totalCount: 0,
            }
          : section,
      );
      return buildMockPullRequestViewsState({ sections });
    },
  },
] as const;

const CASES = PAGES.flatMap((view) =>
  STATES.map((state) => ({
    ...view,
    stateName: state.name,
    prepare: state.prepare,
  })),
);

describe('renderer/routes pull request views visual regression', () => {
  describe.each(THEME_VARIANTS)('$theme $designLanguage', ({ designLanguage, theme }) => {
    it.each(CASES)(
      'captures $name $stateName',
      async ({ element, name, path, readyText, stateName, prepare }) => {
        renderRoute(element, {
          theme,
          designLanguage,
          accounts: [mockGitHubCloudAccount],
          initialEntries: [path],
          pullRequestViewAccount: buildMockPullRequestViewAccountState(),
          pullRequestViews: prepare(),
        });

        await waitFor(() => expect(document.body.textContent).toContain(readyText));

        await expect(page.getByTestId('visual-root')).toMatchScreenshot(
          `${name}-${stateName}-${theme.toLowerCase()}-${designLanguage}`,
        );
      },
    );
  });
});
