import type { Account, ClientID, Forge, Hostname, Token } from '../../types';

/** Cancellation and an absolute deadline for a single authentication operation. */
export interface AuthOperationOptions {
  signal?: AbortSignal;
  deadline?: number;
}

/** Called synchronously after a valid account commit; cancellation cannot undo it. */
export interface AccountCreationOptions extends AuthOperationOptions {
  onCommit?: (replacedAccounts: Account[]) => void;
  /** Atlassian site hostname to record on a Bitbucket account. */
  site?: Hostname;
}

export type AuthMethod =
  | 'Gitify OAuth App'
  | 'Custom OAuth App'
  | 'GitHub CLI'
  | 'Personal Access Token';

export type PlatformType =
  | 'Bitbucket Cloud'
  | 'GitHub Cloud'
  | 'GitHub Enterprise Server'
  | 'GitHub Enterprise Cloud with Data Residency'
  | 'GitLab Cloud'
  | 'GitLab Self-Managed'
  | 'Gitea';

export interface DeviceFlowSession {
  hostname: Hostname;
  clientId: ClientID;
  deviceCode: string;
  userCode: string;
  verificationUri: string;
  intervalSeconds: number;
  expiresAt: number;
}

export interface LoginPersonalAccessTokenOptions {
  hostname: Hostname;
  token: Token;
  /** Atlassian account email — required for Bitbucket Basic Auth. */
  username?: string;
  /** Atlassian site hostname to read Bitbucket notifications from. */
  site?: Hostname;
  /** Defaults to GitHub when omitted. */
  forge?: Forge;
}
