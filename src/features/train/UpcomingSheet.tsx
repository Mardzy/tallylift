import { Body1 } from '@fluentui/react-components';
import { formatDate } from '../../../lib/dates';
import { Button, Sheet } from '../../ui';
import { strings } from './strings';
import { useTrainScreenContext } from './TrainContext';
import { useTrainHomeStyles } from './useTrainHomeStyles.styles';

/** The plans ahead, oldest first: a read-only list of the day and the session (#576). */
export function UpcomingSheet() {
  const c = useTrainHomeStyles();
  const open = useTrainScreenContext(s => s.sheet === 'upcoming');
  const { upcoming, closeSheet, onSheetChange, mirrored } = useTrainScreenContext(s => s);
  return (
    <Sheet
      open={open}
      onOpenChange={onSheetChange}
      title={strings.upcomingTitle}
      mirrored={mirrored}
      actions={{ primary: <Button onClick={closeSheet}>{strings.close}</Button> }}
    >
      <Body1 className={c.muted}>{strings.upcomingText}</Body1>
      <ul className={c.upcomingList} aria-label={strings.upcomingTitle}>
        {upcoming.map(p => (
          <li key={p.date} className={c.upcomingRow}>
            {formatDate(p.date)}
            {p.session && <span className={c.muted}>{strings.upcomingJoin + p.session}</span>}
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
