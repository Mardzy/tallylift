import * as React from 'react';
import { Title3 } from '@fluentui/react-components';
import { TitleBar } from '../../ui';
import { ExerciseConfirm } from './ExerciseConfirm';
import { ExerciseDetailBody } from './ExerciseDetailBody';
import { useExerciseDetailContext } from './exerciseDetailContext';
import { ExerciseEditLink } from './ExerciseEditLink';
import { strings } from './strings';
import { useExerciseDetailStyles } from './useExerciseDetailStyles.styles';

/** One exercise at #/exercises/:id: details, cues, links, history and progress, with Archive and Delete. */
export function ExerciseDetailScreen({ className }: { className?: string }) {
  const exercise = useExerciseDetailContext(s => s.exercise);
  const back = useExerciseDetailContext(s => s.back);
  const embedded = useExerciseDetailContext(s => s.embedded);
  const mirrored = useExerciseDetailContext(s => s.mirrored);
  const headingId = React.useId();
  const classes = useExerciseDetailStyles({ className, mirrored });
  const backProps = back === null ? {} : { backHref: back, backLabel: strings.back };
  const edit = <ExerciseEditLink key="edit" />;
  const Page = embedded ? 'section' : 'main';
  return (
    <Page aria-labelledby={embedded ? headingId : undefined}>
      {embedded ? (
        <div className={classes.heading}>
          <Title3 as="h2" id={headingId}>
            {exercise?.name ?? strings.title}
          </Title3>
          {exercise && edit}
        </div>
      ) : (
        <TitleBar
          title={exercise?.name ?? strings.title}
          mirrored={mirrored}
          {...(exercise && { actions: [edit] as [React.ReactNode] })}
          {...backProps}
        />
      )}
      <ExerciseDetailBody className={className} />
      <ExerciseConfirm />
    </Page>
  );
}
