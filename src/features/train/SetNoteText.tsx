import { Caption1 } from '@fluentui/react-components';
import { useSetTableStyles } from './useSetTableStyles.styles';

/** A set's note under its value in the table; nothing without one. */
export function SetNoteText({ note }: { note?: string | undefined }) {
  const c = useSetTableStyles({});
  return note ? <Caption1 className={c.written}>{note}</Caption1> : null;
}
