import { Caption1 } from '@fluentui/react-components';
import * as React from 'react';
import { Button } from '../../ui';
import { strings } from './strings';
import { useTrainScreenContext } from './TrainContext';
import { useTrainHomeStyles } from './useTrainHomeStyles.styles';

/** One session in the Do a different session sheet; the rotation's next one is the primary button. */
export function SessionOption({ name, next }: { name: string; next: boolean }) {
  const c = useTrainHomeStyles();
  const choose = useTrainScreenContext(s => s.swap.choose);
  const onClick = React.useCallback(() => void choose(name), [choose, name]);
  return (
    <Button appearance={next ? 'primary' : 'secondary'} className={c.sessionButton} onClick={onClick}>
      <span>{name}</span>
      {next && <Caption1>{strings.nextUpTag}</Caption1>}
    </Button>
  );
}
