import { mockPullRequestViewDefinitions } from '../../__mocks__/pull-request-view-mocks';

import {
  PULL_REQUEST_VIEW_GROUP_PRESENTATION,
  PULL_REQUEST_VIEW_PRESENTATION,
} from './presentation';

describe('renderer/components/pullRequests/presentation.ts', () => {
  it('has a presentation for every view definition', () => {
    for (const definition of mockPullRequestViewDefinitions) {
      expect(PULL_REQUEST_VIEW_PRESENTATION[definition.id]).toBeDefined();
      expect(PULL_REQUEST_VIEW_PRESENTATION[definition.id].labelKey).toContain(
        'pull_requests.views.',
      );
    }
  });

  it('has a heading for every group', () => {
    expect(PULL_REQUEST_VIEW_GROUP_PRESENTATION.inbox.headingKey).toBe(
      'pull_requests.groups.inbox',
    );
    expect(PULL_REQUEST_VIEW_GROUP_PRESENTATION.saved.headingKey).toBe(
      'pull_requests.groups.saved',
    );
  });
});
