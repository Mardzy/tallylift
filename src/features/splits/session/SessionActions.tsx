import * as React from 'react';
import { ActionRow, Button } from '../../../ui';
import { sessionStrings as strings } from '../strings';
import { useSessionContext } from './SessionContext';
import { routeSegment } from '../../../shared/route-segment/routeSegment';

/** Edit, Duplicate and Delete the session. Duplicate and Delete act now; Delete asks first. */
export function SessionActions() {
  const name = useSessionContext(s => s.session?.name ?? '');
  const mirrored = useSessionContext(s => s.mirrored);
  const duplicate = useSessionContext(s => s.duplicate);
  const askDelete = useSessionContext(s => s.askDelete);
  const copy = React.useCallback(() => void duplicate(), [duplicate]);
  return (
    <ActionRow
      mirrored={mirrored}
      secondary={
        <>
          <Button onClick={askDelete}>{strings.delete}</Button>
          <Button onClick={copy}>{strings.duplicate}</Button>
        </>
      }
      primary={
        <Button as="a" href={`#/splits/${routeSegment(name)}/edit`} appearance="primary">
          {strings.editSession}
        </Button>
      }
    />
  );
}
