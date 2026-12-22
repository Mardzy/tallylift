import { RotationEditor, SessionEditor } from '../../shared/plan-editor';
import { GallerySection } from './GallerySection';
import { strings } from './strings';
import type { GalleryState } from './useGalleryState';

const SESSION_NAMES = ['Push', 'Pull', 'Legs'];
const EXERCISES = ['Incline Dumbbell Press', 'Lateral Raise', 'Cable Fly'];

/** The session and rotation editors with made-up data, which they change as you use them, each once more mirrored for left-handed mode. */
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
      <GallerySection title={strings.gallerySections.rotationEditor}>
        <RotationEditor rotation={state.rotation} onChange={state.setRotation} sessionNames={SESSION_NAMES} />
      </GallerySection>
      <GallerySection title={strings.gallerySections.rotationEditorMirrored}>
        <RotationEditor
          mirrored
          rotation={state.mirroredRotation}
          onChange={state.setMirroredRotation}
          sessionNames={SESSION_NAMES}
        />
      </GallerySection>
    </>
  );
}
