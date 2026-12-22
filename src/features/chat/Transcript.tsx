import { useChatContext } from './ChatContext';
import { renderItem } from './renderItem';
import { transcriptStrings } from './strings';
import { showWorkingLine } from './transcript';
import { useTranscriptScroll } from './useTranscriptScroll';
import { useTranscriptStyles } from './useTranscriptStyles.styles';
import { WorkingLine } from './WorkingLine';

/** The conversation: your messages, the AI coach's streamed answers and the working line. A polite live region. */
export function Transcript({ className }: { className?: string }) {
  const items = useChatContext(s => s.items);
  const status = useChatContext(s => s.status);
  // The working line needs a tool signal from ChatState to show while a tool runs after text has streamed (#174, #175);
  // until then it shows only while no answer text is streaming.
  const working = showWorkingLine(items, status);
  const { ref, onScroll } = useTranscriptScroll(items, working);
  const classes = useTranscriptStyles({ className });
  return (
    <div
      ref={ref}
      role="log"
      aria-live="polite"
      aria-label={transcriptStrings.transcript}
      className={classes.root}
      onScroll={onScroll}
    >
      {items.map(renderItem)}
      {working && <WorkingLine />}
    </div>
  );
}
