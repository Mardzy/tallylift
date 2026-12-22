import { Field, Select, type SelectOnChangeData } from '@fluentui/react-components';
import * as React from 'react';
import { strings } from './strings';
import { useSessionEditorContext } from './sessionEditorContext';
import { useSessionEditorStyles } from './useSessionEditorStyles.styles';

/** Adds an exercise: choosing one from the list puts it at the end of the session. */
export function AddSlot() {
  const options = useSessionEditorContext(s => s.exerciseOptions);
  const addSlot = useSessionEditorContext(s => s.addSlot);
  const classes = useSessionEditorStyles();
  const change = React.useCallback(
    (_: unknown, data: SelectOnChangeData) => data.value && addSlot(data.value),
    [addSlot],
  );
  return (
    <Field label={strings.addLabel}>
      <Select value="" onChange={change} className={classes.input}>
        <option value="">{strings.addPlaceholder}</option>
        {options.map(name => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </Select>
    </Field>
  );
}
