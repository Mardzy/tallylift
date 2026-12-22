import { Body1 } from '@fluentui/react-components';
import { Button, Sheet } from '../../ui';
import { SessionOption } from './SessionOption';
import { strings } from './strings';
import { useTrainContext } from './TrainContext';
import { useTrainHomeStyles } from './useTrainHomeStyles.styles';

/** Do a different session: any session of the split becomes today's, until a set is logged. */
export function SessionPickerSheet() {
  const c = useTrainHomeStyles();
  const open = useTrainContext(s => s.sheet === 'session');
  const closeSheet = useTrainContext(s => s.closeSheet);
  const onOpenChange = useTrainContext(s => s.onSheetChange);
  const { started, sessions } = useTrainContext(s => s.swap);
  const mirrored = useTrainContext(s => s.mirrored);
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={strings.sessionPickTitle}
      mirrored={mirrored}
      actions={{ primary: <Button onClick={closeSheet}>{strings.close}</Button> }}
    >
      <Body1>{started ? strings.sessionPickStarted : strings.sessionPickText}</Body1>
      {!started && (
        <div className={c.sheetList}>
          {sessions.map(s => (
            <SessionOption key={s.name} name={s.name} next={s.next} />
          ))}
        </div>
      )}
    </Sheet>
  );
}
