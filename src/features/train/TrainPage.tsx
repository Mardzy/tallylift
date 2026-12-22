import type * as React from 'react';
import { SessionPickerSheet } from './SessionPickerSheet';
import { TrainTitleBar } from './TrainTitleBar';
import { useTrainWorkoutStyles } from './useTrainWorkoutStyles.styles';
import { WeekSheet } from './WeekSheet';

/** The frame every state of Train shares: the title bar, the content column and the sheets the bar opens. */
export function TrainPage({ children }: { children: React.ReactNode }) {
  const c = useTrainWorkoutStyles({});
  return (
    <main>
      <TrainTitleBar />
      <div className={c.root}>{children}</div>
      <WeekSheet />
      <SessionPickerSheet />
    </main>
  );
}
