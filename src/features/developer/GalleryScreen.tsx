import { mergeClasses } from '@fluentui/react-components';
import { ListDetailSection } from './ListDetailSection';
import { RowsSection } from './RowsSection';
import { StatesSection } from './StatesSection';
import { TilesSection } from './TilesSection';
import { TitleBarsSection } from './TitleBarsSection';
import { strings } from './strings';
import { galleryClassNames, useGalleryStyles } from './useGalleryStyles.styles';
import { useGalleryState } from './useGalleryState';

/** Every `src/ui/` component in its states, at #/profile/settings/developer/gallery. Switch theme and left-handed in Settings to see the rest. */
export function GalleryScreen({ className }: { className?: string }) {
  const state = useGalleryState();
  const classes = useGalleryStyles();
  return (
    <div
      className={mergeClasses(galleryClassNames.root, classes.root, className)}
      role="region"
      aria-label={strings.galleryLabel}
    >
      <TilesSection />
      <RowsSection />
      <TitleBarsSection />
      <StatesSection />
      <ListDetailSection showDetail={state.showDetail} onShowDetail={state.setShowDetail} />
    </div>
  );
}
