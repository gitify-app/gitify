import { useTranslation } from 'react-i18next';

import { Button, Stack, useConfirm } from '@primer/react';

import { useConfigurationStore } from '../../stores/configuration';

import { rendererLogInfo } from '../../utils/core/logger';

export function SettingsReset({ disabled = false }: Readonly<{ disabled?: boolean }>) {
  const { t } = useTranslation();
  const resetSettings = useConfigurationStore((s) => s.resetSettings);

  const confirm = useConfirm();

  const handleReset = async () => {
    const confirmed = await confirm({
      title: t('settings.reset.confirm_title', 'Reset settings?'),
      content: t(
        'settings.reset.confirm_content',
        'This restores the default settings and the system language. Accounts and filters stay as they are.',
      ),

      confirmButtonContent: t('settings.reset.confirm', 'Reset'),
      cancelButtonContent: t('common.cancel', 'Cancel'),
      confirmButtonType: 'danger',
    });

    if (confirmed) {
      await resetSettings();
      const { snapshot } = useConfigurationStore.getState();
      if (!snapshot?.error && !snapshot?.readOnly) {
        rendererLogInfo('settingsReset', 'Settings have been reset to defaults');
      }
    }
  };

  return (
    <Stack align="center">
      <Button
        className="w-[200px]"
        data-testid="settings-reset"
        disabled={disabled}
        onClick={handleReset}
        variant="danger"
      >
        {t('settings.reset.title', 'Reset Settings')}
      </Button>
    </Stack>
  );
}
