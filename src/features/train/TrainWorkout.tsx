import { Body1, mergeClasses } from '@fluentui/react-components';
import { IconTile } from '../../ui';
import { SessionGlyph } from './SessionGlyph';
import { sessionTile } from './sessionTile';
import { TrainSplit } from './TrainSplit';
import { TrainStack } from './TrainStack';
import { useTrainContext, useTrainScreenContext } from './TrainContext';
import { useTrainHomeStyles } from './useTrainHomeStyles.styles';

/** Today's workout: the session's tile and date, then one column, or from 1024 px the exercises beside the open one. */
export function TrainWorkout() {
  const h = useTrainHomeStyles();
  const mirrored = useTrainContext(s => s.mirrored);
  const longDate = useTrainContext(s => s.train.longDate);
  const title = useTrainContext(s => s.train.title);
  const wide = useTrainScreenContext(s => s.wide);
  return (
    <>
      <div className={mergeClasses(h.heading, mirrored && h.headingMirrored)}>
        <IconTile color={sessionTile(title)}>
          <SessionGlyph />
        </IconTile>
        <Body1>{longDate}</Body1>
      </div>
      {wide ? <TrainSplit /> : <TrainStack />}
    </>
  );
}
