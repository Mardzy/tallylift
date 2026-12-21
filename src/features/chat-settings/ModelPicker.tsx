import {
  Body1,
  Caption1,
  mergeClasses,
  Radio,
  RadioGroup,
  type RadioGroupOnChangeData,
} from '@fluentui/react-components';
import * as React from 'react';
import { MODELS, type ModelId } from '../../shared/coach';
import { strings } from './strings';
import { useCoachScreenStyles } from './useCoachScreenStyles.styles';

/** Opus, Sonnet or Haiku, each with a one-line hint about what it is good for and what it costs. */
export function ModelPicker({ value, onChange }: { value: ModelId; onChange: (value: string) => void }) {
  const classes = useCoachScreenStyles();
  const change = React.useCallback((_e: unknown, data: RadioGroupOnChangeData) => onChange(data.value), [onChange]);
  return (
    <RadioGroup value={value} onChange={change} aria-label={strings.modelLabel} className={classes.modelGroup}>
      {MODELS.map(id => (
        <Radio
          key={id}
          value={id}
          label={
            <span className={classes.modelLabel}>
              <Body1>{strings.modelName(id)}</Body1>
              <Caption1 className={mergeClasses(classes.secondary)}>{strings.modelHint(id)}</Caption1>
            </span>
          }
        />
      ))}
    </RadioGroup>
  );
}
