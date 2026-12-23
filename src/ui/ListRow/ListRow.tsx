import { Link } from '@fluentui/react-components';
import * as React from 'react';
import { ListRowContent } from './ListRowContent';
import { useListRowStyles } from './useListRowStyles.styles';

export interface ListRowProps {
  /** The row's name. A linked row is a link named by it. */
  title: string;
  /** A second line under the title in `Caption1`, such as a short description. Used on More, Settings and Exercises rows. */
  secondary?: string;
  /** A value at the end of the row, such as a count or a setting. */
  trailing?: React.ReactNode;
  /** An `IconTile`. */
  tile?: React.ReactNode;
  /** Makes the row a link and shows a chevron. Without it the row is plain content. */
  href?: string;
  /** Makes the row a button that does something instead of going somewhere, with a chevron. Use `href` or `onClick`, not both. */
  onClick?: () => void;
  /** Extra words read out after the row's own, for an `onClick` row that does more than it says, such as opening the browser. */
  hint?: string;
  /** An `onClick` row that can't be used yet: dimmed, no chevron, still read out with its secondary text. */
  disabled?: boolean;
  /** The row is the open one of a list beside its detail: `aria-current` and a selected background. Linked rows only. */
  current?: boolean;
  /** Left-handed mode: the row reads from the right. */
  mirrored?: boolean;
  className?: string;
}

/** One row of a `ListGroup`: optional tile, title, secondary text and trailing value. At least 48 px tall. */
export function ListRow({
  title,
  secondary,
  trailing,
  tile,
  href,
  onClick,
  hint,
  disabled = false,
  current = false,
  mirrored = false,
  className,
}: ListRowProps) {
  const titleId = React.useId();
  const secondaryId = React.useId();
  const classes = useListRowStyles({ hasTile: Boolean(tile), mirrored, current, className });
  const content = (
    <ListRowContent
      title={title}
      secondary={secondary}
      trailing={trailing}
      tile={tile}
      linked={href !== undefined || (onClick !== undefined && !disabled)}
      mirrored={mirrored}
      titleId={titleId}
      secondaryId={secondaryId}
    />
  );
  return (
    <li className={classes.root}>
      {href === undefined && onClick !== undefined ? (
        <Link
          as="button"
          type="button"
          className={classes.link}
          disabled={disabled}
          onClick={onClick}
          title={hint}
          aria-labelledby={titleId}
          aria-describedby={secondary ? secondaryId : undefined}
        >
          {content}
        </Link>
      ) : href === undefined ? (
        <div className={classes.body}>{content}</div>
      ) : (
        <Link
          href={href}
          className={classes.link}
          aria-labelledby={titleId}
          aria-current={current ? 'page' : undefined}
          aria-describedby={secondary ? secondaryId : undefined}
        >
          {content}
        </Link>
      )}
    </li>
  );
}
