import { Radio, RadioGroup, type RadioGroupOnChangeData } from '@fluentui/react-components';
import * as React from 'react';
import type { ControllerRenderProps } from 'react-hook-form';
import type { SaveAsSessionValues } from './saveAsSessionSchema';
import { strings } from './strings';

/** The two places "Save as a session" can keep the session. */
export function WhereRadios({ field }: { field: ControllerRenderProps<SaveAsSessionValues, 'where'> }) {
  const { value, onChange } = field;
  const change = React.useCallback((_: unknown, data: RadioGroupOnChangeData) => onChange(data.value), [onChange]);
  return (
    <RadioGroup aria-label={strings.saveWhere} value={value} onChange={change}>
      <Radio value="spare" label={strings.saveSpare} />
      <Radio value="rotation" label={strings.saveRotation} />
    </RadioGroup>
  );
}
