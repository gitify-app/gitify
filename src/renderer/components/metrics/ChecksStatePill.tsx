import { useTranslation } from 'react-i18next';

import { CheckIcon, DotFillIcon, XIcon } from '@primer/octicons-react';

import type { TFunction } from 'i18next';

import type { GitifyCheckSummary } from '../../types';
import { IconColor } from '../../types';

import { MetricPill } from './MetricPill';

export interface ChecksStatePillProps {
  checksState?: GitifyCheckSummary['state'];
}

const CHECKS_STATE_DISPLAY = {
  SUCCESS: {
    icon: CheckIcon,
    color: IconColor.GREEN,
    labelKey: 'pull_requests.checks.success',
    defaultLabel: 'Checks passing',
  },
  FAILURE: {
    icon: XIcon,
    color: IconColor.RED,
    labelKey: 'pull_requests.checks.failure',
    defaultLabel: 'Checks failing',
  },
  PENDING: {
    icon: DotFillIcon,
    color: IconColor.YELLOW,
    labelKey: 'pull_requests.checks.pending',
    defaultLabel: 'Checks pending',
  },
} as const;

function getChecksStateLabel(
  checksState: NonNullable<ChecksStatePillProps['checksState']>,
  t: TFunction,
): string {
  switch (checksState) {
    case 'SUCCESS':
      return t('pull_requests.checks.success', 'Checks passing');
    case 'FAILURE':
      return t('pull_requests.checks.failure', 'Checks failing');
    case 'PENDING':
      return t('pull_requests.checks.pending', 'Checks pending');
    default:
      return checksState;
  }
}

export function ChecksStatePill({ checksState }: Readonly<ChecksStatePillProps>) {
  const { t } = useTranslation();

  if (!checksState) {
    return null;
  }

  const display = CHECKS_STATE_DISPLAY[checksState];
  const label = getChecksStateLabel(checksState, t);

  return (
    <MetricPill
      ariaLabel={label}
      color={display.color}
      contents={label}
      icon={display.icon}
      metric={label}
    />
  );
}
