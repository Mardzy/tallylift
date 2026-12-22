import { EntryRow } from './EntryRow';
import type { EntryRow as EntryRowData } from './profileView';
import type { EntryKind } from './useProfileState';

export interface EntryRowsProps {
  kind: EntryKind;
  rows: EntryRowData[];
  editHref: (date: string) => string;
  editLabel: (params: { date: string }) => string;
  deleteLabel: (params: { date: string }) => string;
}

/** The entries of one section, newest first as saved. */
export function EntryRows({ kind, rows, editHref, editLabel, deleteLabel }: EntryRowsProps) {
  return (
    <>
      {rows.map(row => (
        <EntryRow
          key={row.date}
          kind={kind}
          row={row}
          editHref={editHref(row.date)}
          editLabel={editLabel({ date: row.dateLabel })}
          deleteLabel={deleteLabel({ date: row.dateLabel })}
        />
      ))}
    </>
  );
}
