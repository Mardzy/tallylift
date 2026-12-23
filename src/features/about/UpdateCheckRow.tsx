import { ListRow } from '../../ui';
import type { UpdateCheck as UpdateCheckState } from './useUpdateCheck';
import { updateStrings } from './strings';

/** The Check for updates row, for the credits list. A tap while a check runs is ignored by the hook, so the row never loses focus. */
export function UpdateCheckRow({ update, mirrored }: { update: UpdateCheckState; mirrored: boolean }) {
  const { check, checking } = update;
  return (
    <ListRow
      title={checking ? updateStrings.checking : updateStrings.row}
      secondary={updateStrings.rowText}
      onClick={check}
      mirrored={mirrored}
    />
  );
}
