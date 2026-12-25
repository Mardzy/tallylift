import { Button, EmptyState, IconTile, ListGroup, ListRow, SectionHeader } from '../../ui';
import { SessionGlyph } from './SessionGlyph';
import { sessionTile } from './sessionTile';
import { exerciseCount, exerciseLine } from './splitsModel';
import { strings } from './strings';
import { useSplitsContext } from './SplitsContext';
import { routeSegment } from '../../shared/route-segment/routeSegment';

/** The split's sessions, each a row that opens it. Empty, it asks for the first. */
export function SessionsGroup() {
  const program = useSplitsContext(s => s.program);
  const names = useSplitsContext(s => s.names);
  const mirrored = useSplitsContext(s => s.mirrored);
  if (!program) return null;
  if (!program.sessions.length)
    return (
      <EmptyState
        title={strings.noSessionsTitle}
        text={strings.noSessionsText}
        action={
          <Button as="a" href="#/splits/new" appearance="primary">
            {strings.addFirstSession}
          </Button>
        }
      />
    );
  return (
    <ListGroup header={<SectionHeader>{strings.sessionsHeading}</SectionHeader>}>
      {program.sessions.map(session => (
        <ListRow
          key={session.name}
          title={session.name}
          secondary={exerciseLine(session, names)}
          trailing={strings.sessionCount(exerciseCount(session))}
          tile={
            <IconTile color={sessionTile(session.name)}>
              <SessionGlyph />
            </IconTile>
          }
          href={`#/splits/${routeSegment(session.name)}`}
          mirrored={mirrored}
        />
      ))}
    </ListGroup>
  );
}
