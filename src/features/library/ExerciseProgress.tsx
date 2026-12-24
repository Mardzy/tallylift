import { Body1 } from '@fluentui/react-components';
import { fromKg, weightUnit } from '../../../lib/units';
import { SectionHeader } from '../../ui';
import { chartPoints, loadOf } from './exerciseHistoryRules';
import { useExerciseDetailContext } from './exerciseDetailContext';
import { strings } from './strings';
import { useExerciseDetailStyles } from './useExerciseDetailStyles.styles';

const BOX = { width: 300, height: 90, pad: 8 };
const DOT_RADIUS = 4;

/** The top set's weight on each logged day, as a line. Needs two days. */
export function ExerciseProgress() {
  const days = useExerciseDetailContext(s => s.points);
  const units = useExerciseDetailContext(s => s.units);
  const classes = useExerciseDetailStyles();
  const text = strings.detail;
  const points = chartPoints(days, BOX);
  const first = days[0];
  const last = days.at(-1);
  return (
    <section aria-label={text.progress} className={classes.section}>
      <SectionHeader>{text.progress}</SectionHeader>
      {first && last && days.length >= 2 ? (
        <div className={classes.chartBox}>
          <svg
            role="img"
            aria-label={text.chart({
              from: fromKg(loadOf(first.top.load), units),
              to: fromKg(loadOf(last.top.load), units),
              unit: weightUnit(units),
            })}
            viewBox={`0 0 ${BOX.width} ${BOX.height}`}
            className={classes.svg}
          >
            <polyline className={classes.line} points={points.map(p => `${p.x},${p.y}`).join(' ')} />
            {points.map(p => (
              <circle key={p.date} cx={p.x} cy={p.y} r={DOT_RADIUS} className={classes.dot} />
            ))}
          </svg>
        </div>
      ) : (
        <Body1 className={classes.note}>{text.notEnough}</Body1>
      )}
    </section>
  );
}
