import { waitFor } from '@testing-library/react';

import { page } from 'vite-plus/test/browser';

import { renderRoute } from '../../__helpers__/visual-utils';

import { DesignLanguage, Theme } from '../../types';

import { LabelsPill } from './LabelsPill';
import { ReactionsPill } from './ReactionsPill';

it.each([
  ['label', <LabelsPill key="labels" labels={[{ name: 'bug', color: 'd73a4a' }]} />],
  [
    'reaction',
    <ReactionsPill
      key="reactions"
      reactionGroups={[{ content: 'THUMBS_UP', reactors: { totalCount: 1 } }]}
      reactionsCount={1}
    />,
  ],
])('centers a short %s tooltip on its pill', async (_, pill) => {
  renderRoute(
    <div data-testid="metric" style={{ padding: 60, paddingLeft: 200 }}>
      {pill}
    </div>,
    { theme: Theme.LIGHT, designLanguage: DesignLanguage.CLASSIC },
  );
  const trigger = page.getByTestId('metric').getByRole('button');
  await trigger.hover();
  const center = (element: Element) => {
    const { left, width } = element.getBoundingClientRect();
    return left + width / 2;
  };
  await waitFor(() => {
    const tooltip = document.querySelector('.gitify-rich-tooltip');
    expect(tooltip).toBeVisible();
    expect(tooltip!.getClientRects()).toHaveLength(1);
    expect(Math.abs(center(tooltip!) - center(trigger.element()))).toBeLessThan(1);
  });
});
