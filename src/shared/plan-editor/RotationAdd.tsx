import { Field, Select, type SelectOnChangeData } from '@fluentui/react-components';
import * as React from 'react';
import { strings } from './strings';
import { useRotationEditorContext } from './rotationEditorContext';
import { useRotationEditorStyles } from './useRotationEditorStyles.styles';

/** Adds a session to the end of the rotation by choosing it from the plan's sessions. */
export function RotationAdd() {
  const names = useRotationEditorContext(s => s.sessionNames);
  const add = useRotationEditorContext(s => s.add);
  const classes = useRotationEditorStyles();
  const change = React.useCallback((_: unknown, data: SelectOnChangeData) => data.value && add(data.value), [add]);
  return (
    <Field label={strings.rotationAddLabel}>
      <Select value="" onChange={change} className={classes.input}>
        <option value="">{strings.rotationAddPlaceholder}</option>
        {names.map(name => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </Select>
    </Field>
  );
}
