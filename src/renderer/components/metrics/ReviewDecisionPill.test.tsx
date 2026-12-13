import { screen } from '@testing-library/react';

import { renderWithProviders } from '../../__helpers__/test-utils';

import { ReviewDecisionPill } from './ReviewDecisionPill';

describe('renderer/components/metrics/ReviewDecisionPill.tsx', () => {
  it.each([
    ['APPROVED', 'Approved'],
    ['CHANGES_REQUESTED', 'Changes requested'],
    ['REVIEW_REQUIRED', 'Review required'],
  ] as const)('renders %s', (reviewDecision, label) => {
    renderWithProviders(<ReviewDecisionPill reviewDecision={reviewDecision} />);
    expect(screen.getByRole('button', { name: label })).toBeInTheDocument();
  });

  it('renders nothing without a decision', () => {
    const { container } = renderWithProviders(<ReviewDecisionPill />);
    expect(container).toBeEmptyDOMElement();
  });
});
