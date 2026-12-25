import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Banner, Button } from '@primer/react';

import { useConfigurationStore } from '../../stores/configuration';

import { SettingsRow } from './controls/SettingsRow';

export function ConfigurationNotice() {
  const { t } = useTranslation();
  const { snapshot, reload } = useConfigurationStore();
  if (!snapshot || (!snapshot.error && !snapshot.readOnly)) {
    return null;
  }

  const messages = {
    invalid: t('settings.config.invalid', 'Fix the configuration file to resume saving changes.'),
    unreadable: t(
      'settings.config.unreadable',
      'Check that Gitify can read the configuration file.',
    ),
    missing: t(
      'settings.config.missing',
      'Restore the missing configuration file to resume saving changes.',
    ),
    changed: t(
      'settings.config.changed',
      'The file changed on disk. Check the latest values and try your edit again.',
    ),
    write: t(
      'settings.config.write',
      'Gitify couldn’t save your changes. Check file permissions and free space.',
    ),
    unavailable: t(
      'settings.config.unavailable',
      'Configuration is unavailable. Changes won’t be saved.',
    ),
  };
  const readOnlyMessage = snapshot.newerSchema
    ? t('settings.config.newer_schema', 'Update Gitify to edit this configuration file.')
    : t(
        'settings.config.read_only',
        'This configuration file is read-only. Edit it at its source.',
      );
  return (
    <div role="status">
      <Banner
        title={snapshot.error && !snapshot.newerSchema ? messages[snapshot.error] : readOnlyMessage}
        description={snapshot.newerSchema ? undefined : snapshot.detail}
        // The file watcher or the next save clears the other states.
        primaryAction={
          snapshot.error === 'unavailable' ? (
            <Banner.PrimaryAction onClick={() => void reload()}>
              {t('settings.config.retry', 'Try again')}
            </Banner.PrimaryAction>
          ) : undefined
        }
        variant={snapshot.error ? 'warning' : 'info'}
      />
    </div>
  );
}

export function ConfigurationSettings() {
  const { t } = useTranslation();
  const path = useConfigurationStore((s) => s.snapshot?.path);
  const [openFailed, setOpenFailed] = useState(false);

  async function openFile() {
    setOpenFailed(false);
    setOpenFailed(!(await window.gitify.configuration.open().catch(() => false)));
  }

  return (
    <SettingsRow
      caption={
        openFailed && (
          <div role="alert">
            {t(
              'settings.config.open_error',
              'Couldn’t open the file. Copy this path and open it in a text editor.',
            )}{' '}
            <code className="break-all select-text">{path}</code>
          </div>
        )
      }
      label={t('settings.config.title', 'Configuration file')}
      name="configurationFile"
    >
      <Button data-testid="open-configuration" disabled={!path} onClick={openFile} size="small">
        {t('settings.config.open', 'Open file')}
      </Button>
    </SettingsRow>
  );
}
