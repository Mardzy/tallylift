import { SessionEditor } from '../../shared/plan-editor';
import { GallerySection } from './GallerySection';
import { strings } from './strings';
import type { GalleryState } from './useGalleryState';

const EXERCISES = ['Incline Dumbbell Press', 'Lateral Raise', 'Cable Fly'];

/** The session editor with a made-up session, which it changes as you use it, and once more mirrored for left-handed mode. */
export function PlanEditorSection({ state }: { state: GalleryState }) {
  return (
    <>
      <GallerySection title={strings.gallerySections.planEditor}>
        <SessionEditor session={state.session} onChange={state.setSession} exerciseOptions={EXERCISES} />
      </GallerySection>
      <GallerySection title={strings.gallerySections.planEditorMirrored}>
        <SessionEditor
          mirrored
          session={state.mirroredSession}
          onChange={state.setMirroredSession}
          exerciseOptions={EXERCISES}
        />
      </GallerySection>
    </>
  );
}
