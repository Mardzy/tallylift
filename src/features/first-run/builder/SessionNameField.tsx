import { Field, Input, type InputOnChangeData } from '@fluentui/react-components';
import * as React from 'react';
import { useBuilderContext } from './BuilderContext';
import { builderStrings as strings } from './strings';

/** The name of one session. */
export function SessionNameField({ index, name }: { index: number; name: string }) {
  const rename = useBuilderContext(s => s.renameSession);
  const change = React.useCallback((_: unknown, data: InputOnChangeData) => rename(index, data.value), [rename, index]);
  return (
    <Field label={strings.sessionName({ n: index + 1 })}>
      <Input value={name} onChange={change} />
    </Field>
  );
}
