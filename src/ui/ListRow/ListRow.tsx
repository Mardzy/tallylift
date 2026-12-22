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
      linked={href !== undefined}
      mirrored={mirrored}
      titleId={titleId}
      secondaryId={secondaryId}
    />
  );
  return (
    <li className={classes.root}>
      {href === undefined ? (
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
