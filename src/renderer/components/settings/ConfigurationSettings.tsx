import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { FileCodeIcon } from '@primer/octicons-react';
import { Banner, Button, Stack, useConfirm } from '@primer/react';

import { useConfigurationStore } from '../../stores/configuration';

import { SectionHeading } from '../primitives/SectionHeading';

export function ConfigurationNotice() {
  const { t } = useTranslation();
  const snapshot = useConfigurationStore((s) => s.snapshot);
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
      'Configuration is unavailable. Try reloading it in Settings.',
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
        variant={snapshot.error ? 'warning' : 'info'}
      />
    </div>
  );
}

export function ConfigurationSettings() {
  const { t } = useTranslation();
  const { snapshot, reload, reset } = useConfigurationStore();
  const [message, setMessage] = useState('');
  const confirm = useConfirm();

  if (!snapshot) {
    return null;
  }

  async function showFile(action: 'open' | 'reveal') {
    setMessage('');
    const shown = await window.gitify.configuration[action]().catch(() => false);
    if (!shown) {
      setMessage(
        t(
          'settings.config.open_error',
          'Couldn’t open the file. Copy the path and open it in a text editor.',
        ),
      );
    }
  }

  async function changeFile(action: 'reload' | 'reset') {
    if (action === 'reset') {
      const confirmed = await confirm({
        title: t('settings.config.reset_title', 'Reset the configuration file?'),
        content: t(
          'settings.config.reset_content',
          'This removes all saved settings, language and filters from the file. Accounts and account filters stay on this device.',
        ),
        confirmButtonContent: t('settings.config.reset', 'Reset file'),
        cancelButtonContent: t('common.cancel', 'Cancel'),
        confirmButtonType: 'danger',
      });
      if (!confirmed) {
        return;
      }
    }

    setMessage('');
    await (action === 'reload' ? reload() : reset());
    const result = useConfigurationStore.getState().snapshot;
    if (result && !result.error && (action === 'reload' || !result.readOnly)) {
      setMessage(
        action === 'reload'
          ? t('settings.config.reloaded', 'Configuration reloaded.')
          : t('settings.config.cleared', 'Configuration reset to defaults.'),
      );
    }
  }

  return (
    <fieldset className="min-w-0" data-testid="configuration-file">
      <SectionHeading as="legend" icon={FileCodeIcon}>
        {t('settings.config.title', 'Configuration file')}
      </SectionHeading>
      <Stack direction="vertical" gap="condensed">
        {snapshot.path && <code className="text-sm break-all select-text">{snapshot.path}</code>}
        <Stack direction="horizontal" gap="condensed" wrap="wrap">
          <Button size="small" disabled={!snapshot.path} onClick={() => showFile('open')}>
            {t('settings.config.open', 'Open file')}
          </Button>
          <Button size="small" disabled={!snapshot.path} onClick={() => showFile('reveal')}>
            {t('settings.config.reveal', 'Show in folder')}
          </Button>
          <Button size="small" onClick={() => changeFile('reload')}>
            {t('settings.config.reload', 'Reload')}
          </Button>
          <Button
            size="small"
            variant="danger"
            disabled={snapshot.readOnly}
            onClick={() => changeFile('reset')}
          >
            {t('settings.config.reset', 'Reset file')}
          </Button>
        </Stack>
        <div role="status" className="text-sm empty:hidden">
          {message}
        </div>
      </Stack>
    </fieldset>
  );
}
