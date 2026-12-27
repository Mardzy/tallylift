import { Subtitle1, Title2, useEventCallback } from '@fluentui/react-components';
import type * as React from 'react';
import { Button } from '../Button';
import { ChevronIcon } from '../ChevronIcon';
import { useTitleBarBackStep } from './backStepContext';
import { useTitleBarGlobalAction } from './titleBarContext';
import { titleFit } from './titleFit';
import { useTitleBarStyles } from './useTitleBarStyles.styles';

type Back = { backHref: string; backLabel: string } | { backHref?: undefined; backLabel?: undefined };

export type TitleBarProps = Back & {
  /** The page title, and the page's one h1. */
  title: string;
  /** `h2` when another bar on the page already holds the h1, as in two panes side by side. */
  level?: 'h1' | 'h2';
  /** Up to two icon buttons at the end of the bar, 48 px each. */
  actions?: [React.ReactNode, React.ReactNode?];
  /** The tinted band behind the bar. Off for a second bar below another, as over the detail pane of two. */
  band?: boolean;
  /** One line in `Subtitle1`, for phone landscape. */
  compact?: boolean;
  /** Left-handed mode: Back on the right, actions on the left. */
  mirrored?: boolean;
  className?: string;
};

/** The top of a screen, on the tinted title band: Back when there is a parent, the title, and up to two actions. */
export function TitleBar({
  title,
  level = 'h1',
  backHref,
  backLabel,
  actions,
  band = true,
  compact = false,
  mirrored = false,
  className,
}: TitleBarProps) {
  const global = useTitleBarGlobalAction();
  const step = useTitleBarBackStep();
  const onBack = useEventCallback((event: React.MouseEvent) => {
    if (backHref !== undefined && step?.(backHref)) event.preventDefault();
  });
  const last = level === 'h1' ? global : null;
  // Only when Back or an action takes width from it: alone, a long title has the whole bar already.
  const beside = backHref !== undefined || actions || last;
  const fit = beside ? titleFit(title) : 'short';
  const classes = useTitleBarStyles({ band, compact, mirrored, fit, className });
  const Heading = compact ? Subtitle1 : Title2;
  return (
    <header className={classes.root}>
      {backHref !== undefined && (
        <Button
          as="a"
          href={backHref}
          onClick={onBack}
          appearance="subtle"
          className={classes.back}
          aria-label={backLabel}
          icon={<ChevronIcon direction={mirrored ? 'right' : 'left'} />}
        />
      )}
      <Heading as={level} className={classes.title}>
        {title}
      </Heading>
      {(actions || last) && (
        <div className={classes.actions}>
          {actions?.[0]}
          {actions?.[1]}
          {last}
        </div>
      )}
    </header>
  );
}
