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
      <Choice title={strings.build} note={strings.buildNote} glyph="build" color="blue" onClick={s.build} />
      <Choice title={strings.empty} note={strings.emptyNote} glyph="empty" color="slate" onClick={s.startEmpty} />
      <Choice
        title={strings.importSplit}
        note={strings.importNote}
        glyph="import"
        color="purple"
        onClick={noop}
        disabled
      />
      <Choice title={strings.github} note={strings.githubNote} glyph="github" color="green" onClick={s.toGitHub} />
      <Choice
        title={restoreStrings.row}
        note={restoreStrings.hint}
        glyph="restore"
        color="pink"
        onClick={s.restore.pick}
        disabled={s.restore.busy}
      />
      <Choice title={strings.sample} note={strings.sampleNote} glyph="sample" color="orange" onClick={s.trySample} />
      {s.canPickFolder && (
        <Choice title={strings.folder} note={strings.folderNote} glyph="folder" color="teal" onClick={s.pickFolder} />
      )}
    </ListGroup>
  );
}
