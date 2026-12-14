import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { MarkGithubIcon } from '@primer/octicons-react';

import { renderWithProviders } from '../../__helpers__/test-utils';

import { IconColor } from '../../types';

import { MetricPill, type MetricPillProps } from './MetricPill';

describe('renderer/components/metrics/MetricPill.tsx', () => {
  it('renders with metric', () => {
    const props: MetricPillProps = {
      contents: 'Mock Pill',
      metric: 1,
      icon: MarkGithubIcon,
      color: IconColor.GREEN,
    };

    const tree = renderWithProviders(<MetricPill {...props} />);

    expect(tree.container).toMatchSnapshot();
  });

  it('renders without metric', () => {
    const props: MetricPillProps = {
      contents: 'Mock Pill',
      icon: MarkGithubIcon,
      color: IconColor.GREEN,
    };

    const tree = renderWithProviders(<MetricPill {...props} />);

    expect(tree.container).toMatchSnapshot();
  });

  describe('with rich contents', () => {
    const richProps: MetricPillProps = {
      ariaLabel: 'Rich pill',
      color: IconColor.GREEN,
      contents: <span>Rich Pill</span>,
      icon: MarkGithubIcon,
      metric: 1,
    };

    it('shows and hides the tooltip on hover', async () => {
      const tree = renderWithProviders(<MetricPill {...richProps} />);
      const button = tree.getByRole('button', { name: 'Rich pill' });

      expect(button).toHaveAttribute('aria-describedby');
      expect(tree.queryByRole('tooltip')).not.toBeInTheDocument();

      await userEvent.hover(button);
      expect(tree.getByRole('tooltip')).toHaveTextContent('Rich Pill');

      await userEvent.unhover(button);
      await waitFor(() => expect(tree.queryByRole('tooltip')).not.toBeInTheDocument());
    });

    it('shows and hides the tooltip on focus', async () => {
      const tree = renderWithProviders(
        <>
          <MetricPill {...richProps} />
          <button type="button">Next</button>
        </>,
      );

      await userEvent.tab();
      expect(tree.getByRole('button', { name: 'Rich pill' })).toHaveFocus();
      expect(tree.getByRole('tooltip')).toHaveTextContent('Rich Pill');

      await userEvent.tab();
      expect(tree.getByRole('button', { name: 'Next' })).toHaveFocus();
      await waitFor(() => expect(tree.queryByRole('tooltip')).not.toBeInTheDocument());
    });

    it('closes the tooltip on escape', async () => {
      const tree = renderWithProviders(<MetricPill {...richProps} />);

      await userEvent.hover(tree.getByRole('button', { name: 'Rich pill' }));
      expect(tree.getByRole('tooltip')).toBeInTheDocument();

      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(tree.queryByRole('tooltip')).not.toBeInTheDocument());
    });
  });

  it('has a single tab stop when the pill is not clickable', async () => {
    renderWithProviders(
      <>
        <MetricPill color={IconColor.GREEN} contents="Mock Pill" icon={MarkGithubIcon} metric={1} />
        <button type="button">Next</button>
      </>,
    );

    await userEvent.tab();
    expect(screen.getByRole('button', { name: /Mock Pill|1/ })).toHaveFocus();

    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
  });
});
