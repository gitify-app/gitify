import { mockIssueViewDefinitions } from '../../__mocks__/issue-view-mocks';

import { ISSUE_VIEW_PRESENTATION } from './presentation';

describe('renderer/components/issues/presentation.ts', () => {
  it('has a presentation for every issue view', () => {
    for (const definition of mockIssueViewDefinitions) {
      expect(ISSUE_VIEW_PRESENTATION[definition.id]).toBeDefined();
      expect(ISSUE_VIEW_PRESENTATION[definition.id].labelKey).toContain('issues.views.');
    }
  });
});
