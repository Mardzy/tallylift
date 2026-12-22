import { Caption1 } from '@fluentui/react-components';
import { transcriptStrings } from './strings';
import { useWorkingLineStyles } from './useWorkingLineStyles.styles';

/** Three dots and what Claude is doing, while it works and nothing has streamed in yet. */
export function WorkingLine({ className }: { className?: string }) {
  const classes = useWorkingLineStyles({ className });
  return (
    <div className={classes.root}>
      <span className={classes.dots} aria-hidden="true">
        <span className={classes.dot} />
        <span className={classes.second} />
        <span className={classes.third} />
      </span>
      <Caption1>{transcriptStrings.working}</Caption1>
    </div>
  );
}
