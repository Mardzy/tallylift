import * as React from 'react';
import { MessageBar, MessageBarBody, Title3 } from '@fluentui/react-components';
import { Button, EmptyState, SkeletonRows, TitleBar } from '../../ui';
import { EditGlyph } from './EditGlyph';
import { ExerciseActions } from './ExerciseActions';
import { ExerciseCues } from './ExerciseCues';
import { ExerciseConfirm } from './ExerciseConfirm';
import { useExerciseDetailContext } from './exerciseDetailContext';
import { ExerciseFacts } from './ExerciseFacts';
import { ExerciseHistory } from './ExerciseHistory';
import { ExerciseLinks } from './ExerciseLinks';
import { ExerciseProgress } from './ExerciseProgress';
import { LIST_HREF } from './useExerciseDetailActionsState';
import { strings } from './strings';
import { useExerciseDetailStyles } from './useExerciseDetailStyles.styles';

const SKELETON_ROWS = 5;

/** One exercise at #/exercises/:id: details, cues, links, history and progress, with Archive and Delete. */
export function ExerciseDetailScreen({ className }: { className?: string }) {
  const status = useExerciseDetailContext(s => s.status);
  const loadError = useExerciseDetailContext(s => s.loadError);
  const exercise = useExerciseDetailContext(s => s.exercise);
  const id = useExerciseDetailContext(s => s.id);
  const back = useExerciseDetailContext(s => s.back);
  const embedded = useExerciseDetailContext(s => s.embedded);
  const mirrored = useExerciseDetailContext(s => s.mirrored);
  const headingId = React.useId();
  const classes = useExerciseDetailStyles({ className, mirrored });
  const text = strings.detail;
  const backProps = back === null ? {} : { backHref: back, backLabel: strings.back };
  const edit = (
    <Button
      key="edit"
      as="a"
      href={`#/exercises/${encodeURIComponent(id)}/edit`}
      appearance="subtle"
      aria-label={text.edit}
      icon={<EditGlyph />}
    />
  );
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
      <div className={classes.root}>
        {status === 'loading' && <SkeletonRows count={SKELETON_ROWS} label={text.loading} />}
        {status === 'failed' && (
          <MessageBar intent="error">
            <MessageBarBody>{strings.error(loadError ?? '')}</MessageBarBody>
          </MessageBar>
        )}
        {status === 'ready' && !exercise && (
          <EmptyState
            title={text.notFoundTitle}
            text={text.notFoundText}
            action={
              embedded ? undefined : (
                <Button as="a" href={LIST_HREF}>
                  {text.notFoundAction}
                </Button>
              )
            }
          />
        )}
        {status === 'ready' && exercise && (
          <>
            <ExerciseFacts />
            <ExerciseCues />
            <ExerciseLinks />
            <ExerciseHistory />
            <ExerciseProgress />
            <ExerciseActions />
          </>
        )}
      </div>
      <ExerciseConfirm />
    </Page>
  );
}
