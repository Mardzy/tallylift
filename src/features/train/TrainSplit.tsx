import { ListDetail } from '../../ui';
import { TrainDetail } from './TrainDetail';
import { TrainPicker } from './TrainPicker';
import { useTrainContext } from './TrainContext';

/** The workout from 1024 px: the exercises on the left, the open one with its entry and timer on the right. */
export function TrainSplit() {
  const mirrored = useTrainContext(s => s.mirrored);
  return <ListDetail list={<TrainPicker />} detail={<TrainDetail />} showDetail mirrored={mirrored} />;
}
