import { DEFAULT_SETTINGS_STATE } from '../stores/defaults';

import type { Account, SettingsState, Token } from '../types';

import { mockGitHubCloudAccount, mockGitHubEnterpriseServerAccount } from './account-mocks';

export const mockAuth: { accounts: Account[] } = {
  accounts: [mockGitHubCloudAccount, mockGitHubEnterpriseServerAccount],
};

export const mockToken = 'token-123-456' as Token;

export const mockSettings: SettingsState = { ...DEFAULT_SETTINGS_STATE };
