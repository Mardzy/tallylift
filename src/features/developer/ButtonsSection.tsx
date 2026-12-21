import { Button } from '../../ui';
import { GalleryGlyph } from './GalleryGlyph';
import { GallerySection } from './GallerySection';
import { strings } from './strings';
import { useGalleryStyles } from './useGalleryStyles.styles';

/** Every button appearance at one height, and the icon-only button. */
export function ButtonsSection() {
  const classes = useGalleryStyles();
  return (
    <GallerySection title={strings.gallerySections.buttons}>
      <div className={classes.wrap}>
        <Button appearance="primary">{strings.buttonPrimary}</Button>
        <Button>{strings.buttonDefault}</Button>
        <Button appearance="outline">{strings.buttonOutline}</Button>
        <Button appearance="subtle">{strings.buttonSubtle}</Button>
        <Button appearance="transparent">{strings.buttonTransparent}</Button>
        <Button size="small">{strings.buttonSmall}</Button>
        <Button size="large">{strings.buttonLarge}</Button>
        <Button icon={<GalleryGlyph />} aria-label={strings.buttonIconOnly} />
      </div>
    </GallerySection>
  );
}
