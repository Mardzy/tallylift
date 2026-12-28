import { Caption1 } from '@fluentui/react-components';
import { EarlierControl } from './EarlierControl';
import { useProgressContext } from './progressContext';
import { strings } from './strings';
import { useProgressStyles } from './useProgressStyles.styles';
import { WEEKS_PER_PAGE } from './useProgressState';
import { VolumeWeek } from './VolumeWeek';

/** Sets per muscle, one group of rows for each week with sets, newest first. */
export function VolumeWeeks() {
  const weeks = useProgressContext(s => s.weeks);
  const total = useProgressContext(s => s.weekTotal);
  const hasEarlier = useProgressContext(s => s.hasEarlier);
  const showEarlier = useProgressContext(s => s.showEarlier);
  const classes = useProgressStyles();
  return (
    <>
      <Caption1 className={classes.footnote}>{strings.volumeFootnote}</Caption1>
      {weeks.map(w => (
        <VolumeWeek key={w.week} week={w} />
      ))}
      {total > WEEKS_PER_PAGE ? (
        <EarlierControl
          status={strings.weeksShown({ shown: weeks.length, all: total })}
          label={strings.showEarlierWeeks}
          hasMore={hasEarlier}
          onPress={showEarlier}
        />
      ) : null}
    </>
  );
}
