import { useTranslation } from 'react-i18next';

import { ActionList, ActionMenu, Button, Stack, Text } from '@primer/react';

import type { Account } from '../../types';
import { Size } from '../../types';

import { getAccountUUID } from '../../utils/auth/utils';
import { AvatarWithFallback } from '../avatars/AvatarWithFallback';

export interface PullRequestViewAccountSwitcherProps {
  accounts: Account[];
  selectedAccount: Account;
  onSelect: (account: Account) => void;
}

export function PullRequestViewAccountSwitcher({
  accounts,
  selectedAccount,
  onSelect,
}: Readonly<PullRequestViewAccountSwitcherProps>) {
  const { t } = useTranslation();
  const selectedLogin = selectedAccount.user?.login ?? selectedAccount.hostname;

  return (
    <ActionMenu>
      <ActionMenu.Anchor>
        <Button
          aria-label={t('pull_requests.select_account', 'Select account')}
          size="small"
          variant="invisible"
        >
          <Stack align="center" direction="horizontal" gap="condensed">
            <AvatarWithFallback
              alt={selectedLogin}
              name={selectedLogin}
              size={Size.SMALL}
              src={selectedAccount.user?.avatar ?? undefined}
            />
            <Text className="text-xs">{selectedLogin}</Text>
          </Stack>
        </Button>
      </ActionMenu.Anchor>

      <ActionMenu.Overlay width="medium">
        <ActionList>
          {accounts.map((account) => {
            const login = account.user?.login ?? account.hostname;
            const isSelected = getAccountUUID(account) === getAccountUUID(selectedAccount);

            return (
              <ActionList.Item
                active={isSelected}
                key={getAccountUUID(account)}
                onSelect={() => onSelect(account)}
              >
                <ActionList.LeadingVisual>
                  <AvatarWithFallback
                    alt={login}
                    name={login}
                    size={Size.SMALL}
                    src={account.user?.avatar ?? undefined}
                  />
                </ActionList.LeadingVisual>
                {login}
                <ActionList.Description>{account.hostname}</ActionList.Description>
              </ActionList.Item>
            );
          })}
        </ActionList>
      </ActionMenu.Overlay>
    </ActionMenu>
  );
}
