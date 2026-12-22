import { SessionEditorProvider } from './sessionEditorContext';
import { SessionEditorView } from './SessionEditorView';
import { useSessionEditorState, type SessionEditorProps } from './useSessionEditorState';

export type { SessionEditorProps } from './useSessionEditorState';

/**
 * Edits one session of a plan: its name and its exercises in order, with sets, reps, move and remove.
 * Generic over the plan: the caller holds the session and saves it; there are no routes or store calls here.
 * Give it a `key` that names the session being edited, so that editing another one starts the editor afresh.
 */
export function SessionEditor(props: SessionEditorProps) {
  const state = useSessionEditorState(props);
  return (
    <SessionEditorProvider value={state}>
      <SessionEditorView className={props.className} />
    </SessionEditorProvider>
  );
}
