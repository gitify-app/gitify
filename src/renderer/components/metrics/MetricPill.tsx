import { type FC, type ReactNode, useId, useRef, useState } from 'react';

import type { Icon } from '@primer/octicons-react';
import { AnchoredOverlay, Label, Stack, Text, Tooltip } from '@primer/react';

import { cn } from 'cn';

import { type IconColor, Size } from '../../types';

export interface MetricPillProps {
  contents: string | ReactNode;
  metric?: string | number;
  icon?: Icon | FC<{ className?: string; size?: number }>;
  iconElement?: ReactNode;
  color: IconColor;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  metricClassName?: string;
  ariaLabel?: string;
}

export interface MetricPillContentProps {
  metric?: string | number;
  icon?: Icon | FC<{ className?: string; size?: number }>;
  iconElement?: ReactNode;
  color: IconColor;
  metricClassName?: string;
}

/**
 * The visual body of a metric pill (icon + metric). Shared with the overflow
 * catch-all so it uses exactly the same padding and alignment as every other
 * metric pill.
 */
export function MetricPillContent(props: Readonly<MetricPillContentProps>) {
  const Icon = props.icon;

  return (
    <Label className="hover:bg-gitify-notification-pill-hover" size="small" variant="secondary">
      <Stack align="center" direction="horizontal" gap="none">
        {Icon ? <Icon className={props.color} size={Size.XSMALL} /> : props.iconElement}
        {props.metric ? (
          <Text className={cn('text-xxs pl-1', props.metricClassName)}>{props.metric}</Text>
        ) : null}
      </Stack>
    </Label>
  );
}

export function MetricPill(props: Readonly<MetricPillProps>) {
  if (typeof props.contents === 'string') {
    return (
      <Tooltip direction="s" text={props.contents}>
        <button aria-label={props.ariaLabel} type="button" onClick={props.onClick}>
          <MetricPillContent
            color={props.color}
            icon={props.icon}
            iconElement={props.iconElement}
            metric={props.metric}
            metricClassName={props.metricClassName}
          />
        </button>
      </Tooltip>
    );
  }

  return <RichMetricPillTooltip {...props} />;
}

/**
 * Primer's Tooltip only accepts plain text. Label and reaction pills need chip
 * markup in their tooltip, so anchor that rich content in an overlay and mirror
 * the tooltip's hover/focus behaviour.
 */
function RichMetricPillTooltip(props: Readonly<MetricPillProps>) {
  const [isOpen, setIsOpen] = useState(false);
  const anchorRef = useRef<HTMLButtonElement>(null);
  const tooltipId = useId();

  return (
    <>
      <button
        aria-describedby={tooltipId}
        aria-label={props.ariaLabel}
        onBlur={() => setIsOpen(false)}
        onClick={props.onClick}
        onFocus={() => setIsOpen(true)}
        onMouseEnter={() => setIsOpen(true)}
        onMouseLeave={() => setIsOpen(false)}
        ref={anchorRef}
        type="button"
      >
        <MetricPillContent
          color={props.color}
          icon={props.icon}
          iconElement={props.iconElement}
          metric={props.metric}
          metricClassName={props.metricClassName}
        />
      </button>
      <AnchoredOverlay
        align="center"
        anchorOffset={8}
        anchorRef={anchorRef}
        focusTrapSettings={{ disabled: true }}
        focusZoneSettings={{ disabled: true }}
        onClose={() => setIsOpen(false)}
        open={isOpen}
        overlayProps={{
          preventFocusOnClose: true,
          preventFocusOnOpen: true,
          style: {
            background: 'transparent',
            border: 'none',
            borderRadius: 0,
            boxShadow: 'none',
            overflow: 'visible',
            padding: 0,
          },
        }}
        renderAnchor={null}
        side="outside-bottom"
      >
        <span
          className="gitify-rich-tooltip"
          data-component="Tooltip"
          id={tooltipId}
          role="tooltip"
        >
          {props.contents}
        </span>
      </AnchoredOverlay>
    </>
  );
}
