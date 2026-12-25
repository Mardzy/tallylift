import { Field, Input, type InputOnChangeData } from '@fluentui/react-components';
import * as React from 'react';
import { formMessage } from '../../../shared/forms';
import { useBuilderContext } from './BuilderContext';
import { builderStrings as strings } from './strings';

/** The name of one session. */
export function SessionNameField({ index, name }: { index: number; name: string }) {
  const rename = useBuilderContext(s => s.renameSession);
  const change = React.useCallback((_: unknown, data: InputOnChangeData) => rename(index, data.value), [rename, index]);
  const repeated = useBuilderContext(s => s.repeatedNames.includes(index));
  return (
    <Field
      label={strings.sessionName({ n: index + 1 })}
      validationMessage={repeated ? (formMessage('form.session.nameTaken') ?? null) : null}
      validationState={repeated ? 'error' : 'none'}
    >
      <Input value={name} onChange={change} />
    </Field>
  );
}
