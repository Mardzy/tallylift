import { restoreStrings } from '../../shared/restore';
import { ListGroup } from '../../ui';
import { Choice } from './Choice';
import { useFirstRunContext } from './firstRunContext';
import { strings } from './strings';

const noop = () => undefined;

/** The ways to start, in order: build, empty, import (not yet), GitHub, a backup, sample data, and a folder where one can be picked. */
export function StartChoices() {
  const s = useFirstRunContext(x => x);
  return (
    <ListGroup>
      <Choice title={strings.build} note={strings.buildNote} glyph="build" onClick={s.build} />
      <Choice title={strings.empty} note={strings.emptyNote} glyph="empty" onClick={s.startEmpty} />
      <Choice
        title={strings.importSplit}
        note={strings.importNote}
        glyph="import"

        onClick={noop}
        disabled
      />
      <Choice title={strings.github} note={strings.githubNote} glyph="github" onClick={s.toGitHub} />
      <Choice
        title={restoreStrings.row}
        note={restoreStrings.hint}
        glyph="restore"

        onClick={s.restore.pick}
        disabled={s.restore.busy}
      />
      <Choice title={strings.sample} note={strings.sampleNote} glyph="sample" onClick={s.trySample} />
      {s.canPickFolder && (
        <Choice title={strings.folder} note={strings.folderNote} glyph="folder" onClick={s.pickFolder} />
      )}
    </ListGroup>
  );
}
