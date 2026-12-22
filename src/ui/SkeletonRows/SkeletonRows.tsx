import { Skeleton, SkeletonItem } from '@fluentui/react-components';
import { useSkeletonRowsStyles } from './useSkeletonRowsStyles.styles';

export interface SkeletonRowsProps {
  /** How many rows to draw. */
  count: number;
  /** Announced while the list loads. */
  label: string;
  /** Extra classes, merged last so the caller wins. */
  className?: string;
}

/** Loading placeholders shaped like `ListRow`s, in the screen's own layout instead of a spinner. Used by every list while it loads. */
export function SkeletonRows({ count, label, className }: SkeletonRowsProps) {
  const classes = useSkeletonRowsStyles({ className });
  return (
    <Skeleton aria-label={label} className={classes.root}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={classes.row}>
          <SkeletonItem shape="square" className={classes.tile} />
          <div className={classes.lines}>
            <SkeletonItem className={classes.title} />
            <SkeletonItem className={classes.secondary} />
          </div>
        </div>
      ))}
    </Skeleton>
  );
}
