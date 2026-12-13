import { waitFor } from '@testing-library/react';

import { page } from 'vite-plus/test/browser';

import { renderRoute } from '../../__helpers__/visual-utils';
import { mockGitHubCloudAccount } from '../../__mocks__/account-mocks';
import { mockClosedIssueViewItem, mockOpenIssueViewItem } from '../../__mocks__/issue-view-mocks';

import { DesignLanguage, Theme } from '../../types';

import { IssueViewRow } from './IssueViewRow';

const THEME_VARIANTS = [
  { designLanguage: DesignLanguage.CLASSIC, theme: Theme.LIGHT },
  { designLanguage: DesignLanguage.CLASSIC, theme: Theme.DARK },
  { designLanguage: DesignLanguage.GLASS, theme: Theme.LIGHT },
  { designLanguage: DesignLanguage.GLASS, theme: Theme.DARK },
] as const;

describe('renderer/components/issues/IssueViewRow visual regression', () => {
  describe.each(THEME_VARIANTS)('$theme $designLanguage', ({ designLanguage, theme }) => {
    it('captures the open and closed issue states', async () => {
      renderRoute(
        <div>
          <IssueViewRow item={mockOpenIssueViewItem} />
          <IssueViewRow item={mockClosedIssueViewItem} />
        </div>,
        {
          theme,
          designLanguage,
          accounts: [mockGitHubCloudAccount],
          withChrome: false,
        },
      );

      await waitFor(() =>
        expect(document.querySelectorAll('[data-testid="issue-view-row"]')).toHaveLength(2),
      );

      // Park the pointer outside the rows so the capture is the idle state and
      // the hover action rail does not flicker between runs.
      await page.getByTestId('visual-root').hover({ position: { x: 1, y: 300 } });

      await expect(page.getByTestId('visual-root')).toMatchScreenshot(
        `issue-row-states-${theme.toLowerCase()}-${designLanguage}`,
      );
    });
  });
});
