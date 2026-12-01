import userEvent from '@testing-library/user-event';

import { renderWithProviders } from '../../__helpers__/test-utils';

import { LabelsPill, type LabelsPillProps } from './LabelsPill';

describe('renderer/components/metrics/LabelsPill.tsx', () => {
  it('renders without labels or issue fields', () => {
    const props: LabelsPillProps = { labels: [] };

    const tree = renderWithProviders(<LabelsPill {...props} />);

    expect(tree.container).toMatchSnapshot();
  });

  it('renders with labels', async () => {
    const props: LabelsPillProps = {
      labels: [
        { name: 'enhancement', color: 'a2eeef' },
        { name: 'good-first-issue', color: '7057ff' },
      ],
    };

    const tree = renderWithProviders(<LabelsPill {...props} />);

    expect(tree.container).toMatchSnapshot();

    await userEvent.hover(tree.getByRole('button'));

    expect(tree.getByRole('tooltip')).toHaveTextContent('enhancement');
    expect(tree.getByRole('tooltip')).toHaveTextContent('good-first-issue');
  });

  it('reports the total label count when the fetched list is capped', () => {
    const props: LabelsPillProps = {
      labels: Array.from({ length: 25 }, (_, index) => ({
        name: `label-${index}`,
        color: 'a2eeef',
      })),
      labelCount: 30,
    };

    const tree = renderWithProviders(<LabelsPill {...props} />);

    expect(tree.getByRole('button', { name: /30 labels/ })).toBeInTheDocument();
  });

  it('renders field tokens when there are no labels', async () => {
    const props: LabelsPillProps = {
      labels: [],
      issueFields: [{ name: 'Priority', value: 'High', fillColor: '#cf222e' }],
    };

    const tree = renderWithProviders(<LabelsPill {...props} />);

    await userEvent.hover(tree.getByRole('button'));

    expect(tree.getByText('Priority: High')).toBeInTheDocument();
    expect(tree.baseElement.innerHTML).toContain('--label-r: 207');
  });

  it('renders field tokens prepended before labels', async () => {
    const props: LabelsPillProps = {
      labels: [{ name: 'enhancement', color: 'a2eeef' }],
      issueFields: [
        { name: 'Priority', value: 'High', fillColor: '#cf222e' },
        { name: 'Effort', value: '5' },
      ],
    };

    const tree = renderWithProviders(<LabelsPill {...props} />);

    await userEvent.hover(tree.getByRole('button'));

    const textContent = tree.getByRole('tooltip').textContent!;

    expect(textContent).toContain('Priority: High');
    expect(textContent).toContain('Effort: 5');
    expect(textContent).toContain('enhancement');
    expect(textContent.indexOf('Priority: High')).toBeLessThan(textContent.indexOf('enhancement'));
    expect(textContent.indexOf('Effort: 5')).toBeLessThan(textContent.indexOf('enhancement'));
  });
});
