import { Body1, mergeClasses, Subtitle2 } from '@fluentui/react-components';
import { nextUp, rotationList } from '../../../lib/active';
import { Button } from '../../ui';
import { SaveAsSessionSheet } from './SaveAsSessionSheet';
import { strings } from './strings';
import { useTrainScreenContext } from './TrainContext';
import { useTrainHomeStyles } from './useTrainHomeStyles.styles';

/** Which session is next after today's, and a way to keep a one-off workout as a session. Shown above today's session. */
export function RotationCard() {
  const c = useTrainHomeStyles();
  const split = useTrainScreenContext(s => s.split);
  const title = useTrainScreenContext(s => s.train.title);
  const started = useTrainScreenContext(s => s.swap.started);
  const openSave = useTrainScreenContext(s => s.openSave);
  const program = split?.program;
  if (!split || !program || program.status !== 'active' || !program.sessions.length) return null;
  // Today's session counts as done for the rotation once it is started, or once it is planned.
  const after = nextUp(program, split.logs, started ? [] : [title]);
  const inSplit = program.sessions.some(s => s.name.toLowerCase() === title.toLowerCase());
  const count = rotationList(program).length;
  return (
    <section className={mergeClasses(c.card, c.featured)} aria-label={strings.rotation}>
      <Subtitle2 as="h2" className={c.title}>
        {strings.nextUp(after?.name ?? strings.none)}
      </Subtitle2>
      <Body1 className={c.muted}>
        {inSplit ? strings.afterSession({ session: title, count }) : strings.outsideRotation(title)}
      </Body1>
      {!inSplit && (
        <div className={c.actions}>
          <Button onClick={openSave}>{strings.saveAsSession}</Button>
        </div>
      )}
      <SaveAsSessionSheet />
    </section>
  );
}
