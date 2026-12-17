import { useTranslation } from 'react-i18next';

import { GearIcon } from '@primer/octicons-react';
import { Stack } from '@primer/react';

import { useConfigurationStore } from '../stores/configuration';

import { Contents } from '../components/layout/Contents';
import { Page } from '../components/layout/Page';
import { Header } from '../components/primitives/Header';
import { AlertSettings } from '../components/settings/AlertSettings';
import { AppearanceSettings } from '../components/settings/AppearanceSettings';
import {
  ConfigurationNotice,
  ConfigurationSettings,
} from '../components/settings/ConfigurationSettings';
import { InboxSettings } from '../components/settings/InboxSettings';
import { SettingsFooter } from '../components/settings/SettingsFooter';
import { SettingsReset } from '../components/settings/SettingsReset';
import { SystemSettings } from '../components/settings/SystemSettings';
import { TraySettings } from '../components/settings/TraySettings';

export function SettingsRoute() {
  const { t } = useTranslation();
  const readOnly = useConfigurationStore((s) => s.snapshot?.readOnly);

  return (
    <Page testId="settings">
      <Header fetchOnBack icon={GearIcon}>
        {t('settings.title', 'Settings')}
      </Header>

      <Contents paddingBottom scrollFade>
        <Stack direction="vertical" gap="spacious">
          <ConfigurationNotice />
          <fieldset className="contents" disabled={readOnly}>
            <AppearanceSettings />
            <InboxSettings />
            <AlertSettings />
            <TraySettings />
            <SystemSettings />
          </fieldset>
          <ConfigurationSettings />
          <SettingsReset disabled={readOnly} />
        </Stack>
      </Contents>

      <SettingsFooter />
    </Page>
  );
}
