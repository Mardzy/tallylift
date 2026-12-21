import { IconTile, ListGroup, ListRow, SectionHeader } from '../../ui';
import { GalleryGlyph } from './GalleryGlyph';
import { GallerySection } from './GallerySection';
import { strings } from './strings';
import { useGalleryStyles } from './useGalleryStyles.styles';

/** Rows in a group: plain, linked, with a tile, with a value, and mirrored. */
export function RowsSection() {
  const classes = useGalleryStyles();
  return (
    <GallerySection title={strings.gallerySections.rows}>
      <div className={classes.stack}>
        <ListGroup header={<SectionHeader level={3}>{strings.rowGroupHeader}</SectionHeader>}>
          <ListRow title={strings.rowPlain} trailing={strings.rowPlainTrailing} />
          <ListRow
            title={strings.rowLink}
            secondary={strings.rowLinkSecondary}
            href="#/profile/settings/developer/gallery"
          />
          <ListRow
            title={strings.rowTile}
            secondary={strings.rowTileSecondary}
            tile={
              <IconTile color="blue">
                <GalleryGlyph />
              </IconTile>
            }
            href="#/profile/settings/developer/gallery"
          />
          <ListRow
            title={strings.rowTrailing}
            trailing={strings.rowTrailingValue}
            href="#/profile/settings/developer/gallery"
          />
        </ListGroup>
        <ListGroup>
          <ListRow
            mirrored
            title={strings.rowMirrored}
            secondary={strings.rowMirroredSecondary}
            tile={
              <IconTile color="yellow">
                <GalleryGlyph />
              </IconTile>
            }
            href="#/profile/settings/developer/gallery"
          />
        </ListGroup>
      </div>
    </GallerySection>
  );
}
