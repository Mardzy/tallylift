import type * as React from 'react';
import { PlanSessionSheet } from './PlanSessionSheet';
import { SessionPickerSheet } from './SessionPickerSheet';
import { useTrainScreenContext } from './TrainContext';
import { TrainTitleBar } from './TrainTitleBar';
import { useTrainWorkoutStyles } from './useTrainWorkoutStyles.styles';
import { UpcomingSheet } from './UpcomingSheet';
import { WeekSheet } from './WeekSheet';

/** The frame every state of Train shares: the title bar, the content column and the sheets the bar opens. */
export function TrainPage({ children }: { children: React.ReactNode }) {
  const wide = useTrainScreenContext(s => s.wide && s.mode === 'workout');
  const c = useTrainWorkoutStyles({ wide });
  return (
    <main>
      <TrainTitleBar />
      <div className={c.root}>{children}</div>
      <WeekSheet />
      <SessionPickerSheet />
      <PlanSessionSheet />
      <UpcomingSheet />
    </main>
  );
}
