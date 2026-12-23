import * as React from 'react';
import type { PlanSession } from '../../../../lib/templates';
import { SessionEditor } from '../../../shared/plan-editor';
import { ActionRow, Button } from '../../../ui';
import { useBuilderContext } from './BuilderContext';
import { builderStrings as strings } from './strings';
import { useBuilderStyles } from './useBuilderStyles.styles';

/** One session of the plan: its editor, then Duplicate session and Remove session. */
export function SessionBlock({ index }: { index: number }) {
  const session = useBuilderContext(s => s.edit.plan?.sessions[index]);
  const extra = useBuilderContext(s => s.edit.extraIssues[index]);
  const exercises = useBuilderContext(s => s.edit.exercises);
  const units = useBuilderContext(s => s.edit.units);
  const canRemove = useBuilderContext(s => s.edit.canRemove);
  const mirrored = useBuilderContext(s => s.mirrored);
  const changeSession = useBuilderContext(s => s.edit.changeSession);
  const duplicate = useBuilderContext(s => s.edit.duplicate);
  const askRemove = useBuilderContext(s => s.edit.askRemove);
  const classes = useBuilderStyles();
  const change = React.useCallback((next: PlanSession) => changeSession(index, next), [changeSession, index]);
  const copy = React.useCallback(() => duplicate(index), [duplicate, index]);
  const remove = React.useCallback(() => askRemove(index), [askRemove, index]);
  if (!session) return null;
  const name = session.name.trim() || strings.sessionBlock({ n: index + 1 });
  return (
    <section aria-label={strings.sessionBlock({ n: index + 1 })} className={classes.block}>
      <SessionEditor
        session={session}
        onChange={change}
        exerciseOptions={exercises}
        issues={extra ?? []}
        weightUnits={units}
        mirrored={mirrored}
      />
      <ActionRow
        mirrored={mirrored}
        secondary={
          <Button disabled={!canRemove} onClick={remove} aria-label={strings.removeLabel({ name })}>
            {strings.removeSession}
          </Button>
        }
        primary={
          <Button onClick={copy} aria-label={strings.duplicateLabel({ name })}>
            {strings.duplicateSession}
          </Button>
        }
      />
    </section>
  );
}
