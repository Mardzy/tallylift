import { Button } from '@fluentui/react-components';
import { EmptyState, SkeletonRows } from '../../ui';
import { GalleryGlyph } from './GalleryGlyph';
import { GallerySection } from './GallerySection';
import { strings } from './strings';
import { useGalleryStyles } from './useGalleryStyles.styles';

/** An empty list and a loading one. */
export function StatesSection() {
  const classes = useGalleryStyles();
  return (
    <GallerySection title={strings.gallerySections.states}>
      <div className={classes.stack}>
        <EmptyState
          icon={<GalleryGlyph />}
          title={strings.emptyTitle}
          text={strings.emptyText}
          action={
            <Button appearance="primary" className={classes.button}>
              {strings.emptyAction}
            </Button>
          }
        />
        <SkeletonRows count={3} label={strings.loadingLabel} />
      </div>
    </GallerySection>
  );
}
