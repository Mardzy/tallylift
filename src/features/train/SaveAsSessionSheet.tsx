import { Field, Input, Radio, RadioGroup } from '@fluentui/react-components';
import { Button, Sheet } from '../../ui';
import { strings } from './strings';
import { useTrainScreenContext } from './TrainContext';
import { useSaveAsSessionState } from './useSaveAsSessionState';
import { useTrainHomeStyles } from './useTrainHomeStyles.styles';

/** Save as a session: name today's workout and keep it as a spare session or at the end of the rotation. */
export function SaveAsSessionSheet() {
  const c = useTrainHomeStyles();
  const open = useTrainScreenContext(s => s.sheet === 'save');
  const { store, split, closeSheet, onSheetChange, reset, mirrored } = useTrainScreenContext(s => s);
  const date = useTrainScreenContext(s => s.train.date);
  const title = useTrainScreenContext(s => s.train.title);
  const form = useSaveAsSessionState({
    store,
    info: split,
    date: date ?? '',
    sessionName: title,
    onClose: closeSheet,
    onDone: reset,
  });
  return (
    <Sheet
      open={open}
      onOpenChange={onSheetChange}
      title={strings.saveAsSession}
      mirrored={mirrored}
      actions={{
        primary: (
          <Button appearance="primary" onClick={form.save}>
            {strings.save}
          </Button>
        ),
        secondary: <Button onClick={closeSheet}>{strings.cancel}</Button>,
      }}
    >
      <div className={c.stack}>
        <Field
          label={strings.saveNameLabel}
          validationState={form.error ? 'error' : 'none'}
          validationMessage={form.error}
        >
          <Input aria-label={strings.saveName} value={form.name} onChange={form.onNameChange} />
        </Field>
        <RadioGroup
          aria-label={strings.saveWhere}
          value={form.inRotation ? 'rotation' : 'spare'}
          onChange={form.onWhereChange}
        >
          <Radio value="spare" label={strings.saveSpare} />
          <Radio value="rotation" label={strings.saveRotation} />
        </RadioGroup>
      </div>
    </Sheet>
  );
}
