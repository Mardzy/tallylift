import { Caption1 } from '@fluentui/react-components';
import { transcriptStrings } from './strings';
import { useWorkingLineStyles } from './useWorkingLineStyles.styles';

/** The tool's own words, or "Working…": the name comes from the model, so only the keys we list count. */
export const workingText = (tool: string | null): string =>
  tool !== null && Object.hasOwn(transcriptStrings.workingTool, tool)
    ? (transcriptStrings.workingTool[tool] ?? transcriptStrings.working)
    : transcriptStrings.working;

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
      <Caption1>{workingText(tool)}</Caption1>
    </div>
  );
}
