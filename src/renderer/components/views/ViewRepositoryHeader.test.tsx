import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { renderWithProviders } from '../../__helpers__/test-utils';
import { mockOpenPullRequestViewItem } from '../../__mocks__/pull-request-view-mocks';

import * as links from '../../utils/system/links';
import { ViewRepositoryHeader, type ViewRepositoryHeaderProps } from './ViewRepositoryHeader';

describe('renderer/components/views/ViewRepositoryHeader.tsx', () => {
  const props: ViewRepositoryHeaderProps = {
    repository: mockOpenPullRequestViewItem.repository,
    repoName: 'gitify-app/gitify',
    count: 4,
    isCollapsed: false,
    onToggle: vi.fn(),
    testId: 'view-repository-header',
  };

  it('renders the repository name and item count', () => {
    renderWithProviders(<ViewRepositoryHeader {...props} />);

    expect(screen.getByText('gitify-app/gitify')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByTestId('view-repository-header')).toBeInTheDocument();
  });

  it('opens the repository from the header', async () => {
    const openRepositorySpy = vi.spyOn(links, 'openRepository').mockImplementation(vi.fn());

    renderWithProviders(<ViewRepositoryHeader {...props} />);
    await userEvent.click(screen.getByRole('button', { name: /Open repository/ }));

    expect(openRepositorySpy).toHaveBeenCalledWith(props.repository);
    expect(props.onToggle).not.toHaveBeenCalled();
  });

  it('toggles the group from the header and the chevron', async () => {
    const onToggle = vi.fn();
    renderWithProviders(<ViewRepositoryHeader {...props} onToggle={onToggle} />);

    await userEvent.click(screen.getByTestId('view-repository-header'));
    await userEvent.click(screen.getByRole('button', { name: 'Hide repository items' }));

    expect(onToggle).toHaveBeenCalledTimes(2);
  });

  it('offers a show label when collapsed', () => {
    renderWithProviders(<ViewRepositoryHeader {...props} isCollapsed />);

    expect(screen.getByRole('button', { name: 'Show repository items' })).toBeInTheDocument();
  });
});
