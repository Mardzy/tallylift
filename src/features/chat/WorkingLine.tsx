import { Caption1 } from '@fluentui/react-components';
import { transcriptStrings } from './strings';
import { useWorkingLineStyles } from './useWorkingLineStyles.styles';

/** Three dots and what Claude is doing (`tool` is the one running), while it works and nothing has streamed in yet. */
export function WorkingLine({ className, tool = null }: { className?: string; tool?: string | null }) {
  const classes = useWorkingLineStyles({ className });
  return (
    <div className={classes.root}>
      <span className={classes.dots} aria-hidden="true">
        <span className={classes.dot} />
        <span className={classes.second} />
        <span className={classes.third} />
      </span>
      <Caption1>{(tool !== null && transcriptStrings.workingTool[tool]) || transcriptStrings.working}</Caption1>
    </div>
  );
}
