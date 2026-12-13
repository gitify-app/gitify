import { waitFor } from '@testing-library/react';

import { page } from 'vite-plus/test/browser';

import { renderRoute } from '../__helpers__/visual-utils';
import { mockGitHubCloudAccount } from '../__mocks__/account-mocks';
import {
  buildMockIssueViewAccountState,
  buildMockIssueViewSections,
  buildMockIssueViewsState,
} from '../__mocks__/issue-view-mocks';

import { DesignLanguage, Theme } from '../types';

import { getErrorDetails } from '../utils/core/errors';
import { IssuesRoute } from './Issues';

const THEME_VARIANTS = [
  { designLanguage: DesignLanguage.CLASSIC, theme: Theme.LIGHT },
  { designLanguage: DesignLanguage.CLASSIC, theme: Theme.DARK },
  { designLanguage: DesignLanguage.GLASS, theme: Theme.LIGHT },
  { designLanguage: DesignLanguage.GLASS, theme: Theme.DARK },
] as const;

function emptySections() {
  return buildMockIssueViewSections().map((section) => ({
    ...section,
    items: [],
    totalCount: 0,
  }));
}

const STATES = [
  {
    name: 'loaded',
    prepare: () => buildMockIssueViewsState(),
  },
  {
    name: 'empty',
    prepare: () => buildMockIssueViewsState({ sections: emptySections() }),
  },
  {
    name: 'error',
    prepare: () => {
      const sections = buildMockIssueViewSections().map((section) =>
        section.definition.id === 'assigned'
          ? {
              ...section,
              error: getErrorDetails('RATE_LIMITED'),
              items: [],
              totalCount: 0,
            }
          : section,
      );
      return buildMockIssueViewsState({ sections });
    },
  },
] as const;

describe('renderer/routes/Issues visual regression', () => {
  describe.each(THEME_VARIANTS)('$theme $designLanguage', ({ designLanguage, theme }) => {
    it.each(STATES)('captures $name', async ({ name, prepare }) => {
      renderRoute(<IssuesRoute />, {
        theme,
        designLanguage,
        accounts: [mockGitHubCloudAccount],
        initialEntries: ['/issues'],
        issueViewAccount: buildMockIssueViewAccountState(),
        issueViews: prepare(),
      });

      await waitFor(() => expect(document.body.textContent).toContain('Assigned to me'));

      await expect(page.getByTestId('visual-root')).toMatchScreenshot(
        `issues-${name}-${theme.toLowerCase()}-${designLanguage}`,
      );
    });
  });
});
