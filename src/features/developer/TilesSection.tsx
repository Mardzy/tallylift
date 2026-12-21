import { Caption1 } from '@fluentui/react-components';
import { ICON_TILE_COLOURS, IconTile } from '../../ui';
import { GalleryGlyph } from './GalleryGlyph';
import { GallerySection } from './GallerySection';
import { strings } from './strings';
import { useGalleryStyles } from './useGalleryStyles.styles';

/** The nine tile colours. */
export function TilesSection() {
  const classes = useGalleryStyles();
  return (
    <GallerySection title={strings.gallerySections.tiles}>
      <ul className={classes.tiles}>
        {ICON_TILE_COLOURS.map(colour => (
          <li key={colour} className={classes.tile}>
            <IconTile color={colour}>
              <GalleryGlyph />
            </IconTile>
            <Caption1>{strings.tileName({ colour })}</Caption1>
          </li>
        ))}
      </ul>
    </GallerySection>
  );
}
