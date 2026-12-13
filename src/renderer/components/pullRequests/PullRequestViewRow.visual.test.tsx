import { waitFor } from '@testing-library/react';

import { page } from 'vite-plus/test/browser';

import { renderRoute } from '../../__helpers__/visual-utils';
import { mockGitHubCloudAccount } from '../../__mocks__/account-mocks';
import {
  mockClosedPullRequestViewItem,
  mockDraftPullRequestViewItem,
  mockMergedPullRequestViewItem,
  mockOpenPullRequestViewItem,
} from '../../__mocks__/pull-request-view-mocks';

import { DesignLanguage, Theme } from '../../types';

import { PullRequestViewRow } from './PullRequestViewRow';

const THEME_VARIANTS = [
  { designLanguage: DesignLanguage.CLASSIC, theme: Theme.LIGHT },
  { designLanguage: DesignLanguage.CLASSIC, theme: Theme.DARK },
  { designLanguage: DesignLanguage.GLASS, theme: Theme.LIGHT },
  { designLanguage: DesignLanguage.GLASS, theme: Theme.DARK },
] as const;

describe('renderer/components/pullRequests/PullRequestViewRow visual regression', () => {
  describe.each(THEME_VARIANTS)('$theme $designLanguage', ({ designLanguage, theme }) => {
    it('captures the four pull request states', async () => {
      renderRoute(
        <div>
          <PullRequestViewRow item={mockOpenPullRequestViewItem} />
          <PullRequestViewRow item={mockDraftPullRequestViewItem} />
          <PullRequestViewRow item={mockMergedPullRequestViewItem} />
          <PullRequestViewRow item={mockClosedPullRequestViewItem} />
        </div>,
        {
          theme,
          designLanguage,
          accounts: [mockGitHubCloudAccount],
          withChrome: false,
        },
      );

      await waitFor(() =>
        expect(document.querySelectorAll('[data-testid="pull-request-view-row"]')).toHaveLength(4),
      );

      // Park the pointer outside the rows so the capture is the idle state and
      // the hover action rail does not flicker between runs.
      await page.getByTestId('visual-root').hover({ position: { x: 1, y: 300 } });

      await expect(page.getByTestId('visual-root')).toMatchScreenshot(
        `pull-request-row-states-${theme.toLowerCase()}-${designLanguage}`,
      );
    });
  });
});
