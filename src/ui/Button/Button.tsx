import { Button as FluentButton, type ButtonProps as FluentButtonProps } from '@fluentui/react-components';
import type * as React from 'react';
import { useButtonStyles } from './useButtonStyles.styles';

type WithLabel = FluentButtonProps & { children: React.ReactNode };
/** An icon-only button has no text, so it must say what it does. */
type IconOnly = Omit<FluentButtonProps, 'children'> & { 'aria-label': string; children?: never };

export type ButtonProps = WithLabel | IconOnly;

/**
 * Fluent's Button at one height, 48 px, whatever its size or appearance. Icon-only buttons are 48 x 48.
 * Used by every screen, and inside ActionRow, Segmented and Stepper.
 */
export function Button({ className, ...props }: ButtonProps) {
  const iconOnly = props.children === undefined || props.children === null;
  const classes = useButtonStyles({ iconOnly, className });
  return <FluentButton {...(props as FluentButtonProps)} className={classes.root} />;
}
