import { screen } from '@testing-library/react';

import { renderWithProviders } from '../../__helpers__/test-utils';

import { ChecksStatePill } from './ChecksStatePill';

describe('renderer/components/metrics/ChecksStatePill.tsx', () => {
  it.each([
    ['SUCCESS', 'Checks passing'],
    ['FAILURE', 'Checks failing'],
    ['PENDING', 'Checks pending'],
  ] as const)('renders %s', (checksState, label) => {
    renderWithProviders(<ChecksStatePill checksState={checksState} />);
    expect(screen.getByRole('button', { name: label })).toBeInTheDocument();
  });

  it('renders nothing without a checks state', () => {
    const { container } = renderWithProviders(<ChecksStatePill />);
    expect(container).toBeEmptyDOMElement();
  });
});
