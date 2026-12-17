import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { PersonIcon } from '@primer/octicons-react';

import { navigateMock, renderWithProviders } from '../__helpers__/test-utils';

import type { GitifyError } from '../types';

import { getErrorDetails } from '../utils/core/errors';
import { randomElement } from '../utils/core/random';
import { Oops } from './Oops';

describe('renderer/components/Oops.tsx', () => {
  it('keeps the emoji when the same error is rendered again', () => {
    const error = getErrorDetails('UNKNOWN');
    const tree = renderWithProviders(<Oops error={error} />);
    tree.rerender(<Oops error={error} fullHeight={false} />);
    expect(randomElement).toHaveBeenCalledOnce();
  });

  it('renders itself & its children - specified error', async () => {
    const mockError = {
      title: 'Error title',
      descriptions: ['Error description'],
      emojis: ['🔥'],
    };

    let tree: ReturnType<typeof renderWithProviders> | null = null;

    await act(async () => {
      tree = renderWithProviders(<Oops error={mockError} />);
    });

    expect(tree!.container).toMatchSnapshot();
  });

  it('renders itself & its children - fallback to unknown error', async () => {
    let tree: ReturnType<typeof renderWithProviders> | null = null;

    await act(async () => {
      tree = renderWithProviders(<Oops error={null as unknown as GitifyError} />);
    });

    expect(tree!.container).toMatchSnapshot();
  });

  it('renders action buttons and navigate on click', async () => {
    const mockError = {
      title: 'Error title',
      descriptions: ['Error description'],
      emojis: ['🔥'],
      actions: [
        {
          label: 'Go somewhere',
          route: '/somewhere',
          variant: 'danger' as const,
          icon: PersonIcon,
        },
      ],
    };

    renderWithProviders(<Oops error={mockError} />);

    await userEvent.click(screen.getByText('Go somewhere'));

    expect(navigateMock).toHaveBeenCalledWith('/somewhere');
  });

  it('renders a recovery action alongside the error actions', async () => {
    const recovery = vi.fn();

    const mockError = {
      title: 'Error title',
      descriptions: ['Error description'],
      emojis: ['🔥'],
      actions: [
        {
          label: 'Go somewhere',
          route: '/somewhere',
          variant: 'danger' as const,
          icon: PersonIcon,
        },
      ],
    };

    renderWithProviders(
      <Oops
        error={mockError}
        recovery={{ icon: PersonIcon, label: 'Reload', onClick: recovery }}
      />,
    );

    expect(screen.getByText('Go somewhere')).toBeInTheDocument();

    await userEvent.click(screen.getByText('Reload'));

    expect(recovery).toHaveBeenCalledTimes(1);
  });
});
