import { Button as FluentButton, type ButtonProps as FluentButtonProps } from '@fluentui/react-components';
import type * as React from 'react';
import { useButtonStyles } from './useButtonStyles.styles';

type WithLabel = FluentButtonProps & { children: React.ReactNode };
/** An icon-only button has no text, so it must say what it does. */
type IconOnly = Omit<FluentButtonProps, 'children'> & { 'aria-label': string; children?: never };

/** Set on a primary button, or on a row of controls such as a stepper: the AI coach's floating button yields while one is under it. */
export const PRIMARY_ACTION_ATTRIBUTE = 'data-primary-action';

/** React 19: `ref` is a prop. */
export type ButtonProps = (WithLabel | IconOnly) & { ref?: React.Ref<HTMLButtonElement> };

/**
 * Fluent's Button at one height, 48 px, whatever its size or appearance. Icon-only buttons are 48 x 48.
 * Used by every screen, and inside ActionRow, Segmented and Stepper.
 *
 * Pass `appearance="primary"` for the one main action of a screen or form: it differs by colour, never by size.
 * The other appearances are secondary (the default), outline, subtle and transparent. `size` changes the text and
 * padding but never the 48 px height. An icon-only button needs an `aria-label` (the type requires it).
 */
export function Button({ className, ...props }: ButtonProps) {
  const iconOnly = props.children === undefined || props.children === null;
  const classes = useButtonStyles({ iconOnly, className });
  // A primary button is the screen's one main action: the AI coach's floating button yields while it is under it.
  const marker = props.appearance === 'primary' ? { [PRIMARY_ACTION_ATTRIBUTE]: '' } : undefined;
  const link = iconOnly && props.as === 'a' ? iconLinkProps(props) : undefined;
  return <FluentButton {...(link ?? (props as FluentButtonProps))} {...marker} className={classes.root} />;
}

/**
 * An icon-only link has no text, so Android's accessibility tree falls back to the last part of its `href` as the
 * node's text: "more", "new", "Barbell%20Back%20Squat". It stays a link to a screen reader (`role="link"`) but is a
 * `<button>` that sets the hash, so no URL sits on the node. `data-href` keeps where it goes, for tests and tools.
 */
function iconLinkProps(props: ButtonProps): FluentButtonProps {
  const { as: _as, href, onClick, ...rest } = props as FluentButtonProps & { as: 'a'; href?: string };
  return {
    ...rest,
    role: 'link',
    'data-href': href,
    onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
      (onClick as React.MouseEventHandler<HTMLButtonElement> | undefined)?.(event);
      if (href !== undefined && !event.defaultPrevented) {
        goTo(href);
      }
    },
  } as FluentButtonProps;
}

function goTo(href: string) {
  if (href.startsWith('#')) {
    window.location.hash = href;
  } else {
    window.location.assign(href);
  }
}
