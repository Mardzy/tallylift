import { mergeClasses } from '@fluentui/react-components';
import { ActionRowsSection } from './ActionRowsSection';
import { ButtonsSection } from './ButtonsSection';
import { ControlsSection } from './ControlsSection';
import { ListDetailSection } from './ListDetailSection';
import { PlanEditorSection } from './PlanEditorSection';
import { RowsSection } from './RowsSection';
import { SheetsSection } from './SheetsSection';
import { StatesSection } from './StatesSection';
import { TilesSection } from './TilesSection';
import { TitleBarsSection } from './TitleBarsSection';
import { strings } from './strings';
import { galleryClassNames, useGalleryStyles } from './useGalleryStyles.styles';
import { useGalleryState } from './useGalleryState';

/** Every `src/ui/` component in its states, at #/more/settings/developer/gallery. Switch theme and left-handed in Settings to see the rest. */
export function GalleryScreen({ className }: { className?: string }) {
  const state = useGalleryState();
  const classes = useGalleryStyles();
  return (
    <div
      className={mergeClasses(galleryClassNames.root, classes.root, className)}
      role="region"
      aria-label={strings.galleryLabel}
    >
      <ButtonsSection />
      <ActionRowsSection />
      <ControlsSection state={state} />
      <SheetsSection state={state} />
      <TilesSection />
      <RowsSection />
      <TitleBarsSection />
      <StatesSection />
      <PlanEditorSection state={state} />
      <ListDetailSection showDetail={state.showDetail} onShowDetail={state.setShowDetail} />
    </div>
  );
}
