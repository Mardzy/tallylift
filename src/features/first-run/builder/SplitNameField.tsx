import { Body1, Field, Input, type InputOnChangeData } from '@fluentui/react-components';
import * as React from 'react';
import { useBuilderContext } from './BuilderContext';
import { builderStrings as strings } from './strings';

/** The split's name, and the note that the starting weights are only placeholders. */
export function SplitNameField() {
  const name = useBuilderContext(s => s.edit.plan?.name ?? '');
  const setName = useBuilderContext(s => s.edit.setSplitName);
  const change = React.useCallback((_: unknown, data: InputOnChangeData) => setName(data.value), [setName]);
  return (
    <div>
      <Field label={strings.splitName}>
        <Input value={name} onChange={change} />
      </Field>
      <Body1>{strings.placeholderNote}</Body1>
    </div>
  );
}
