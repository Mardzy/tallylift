import { Body1 } from '@fluentui/react-components';
import { Button, ListDetail, TitleBar } from '../../ui';
import { AddGlyph } from './AddGlyph';
import { ExerciseDetailContainer } from './ExerciseDetailContainer';
import { FilterSheet } from './FilterSheet';
import { LibraryPane } from './LibraryPane';
import { useLibraryContext } from './libraryContext';
import { strings } from './strings';
import { useLibraryStyles } from './useLibraryStyles.styles';

/**
 * The exercise library at #/exercises and #/exercises/:id. Under 1024 px the list and a picked exercise take the
 * screen one at a time, with Back from the exercise; from 1024 px they sit side by side and there is no Back.
 */
export function LibraryScreen({ className }: { className?: string }) {
  const mirrored = useLibraryContext(s => s.mirrored);
  const wide = useLibraryContext(s => s.wide);
  const store = useLibraryContext(s => s.store);
  const id = useLibraryContext(s => s.id);
  const back = useLibraryContext(s => s.back);
  const classes = useLibraryStyles({ mirrored, className });
  if (id !== null && !wide) return <ExerciseDetailContainer store={store} id={id} back={back} />;
  const backProps = back === null || id !== null ? {} : { backHref: back, backLabel: strings.back };
  const add = <Button as="a" href="#/exercises/new" appearance="subtle" aria-label={strings.add} icon={<AddGlyph />} />;
  const picked =
    id === null ? (
      <Body1 className={classes.hint}>{strings.pickExercise}</Body1>
    ) : (
      <ExerciseDetailContainer key={id} store={store} id={id} back={null} embedded />
    );
  return (
    <main>
      <TitleBar title={strings.title} mirrored={mirrored} actions={[add]} {...backProps} />
      <ListDetail list={<LibraryPane />} detail={picked} showDetail={id !== null} mirrored={mirrored} />
      <FilterSheet />
    </main>
  );
}
