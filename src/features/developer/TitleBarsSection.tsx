import { Button } from '@fluentui/react-components';
import { TitleBar } from '../../ui';
import { GalleryGlyph } from './GalleryGlyph';
import { GallerySection } from './GallerySection';
import { strings } from './strings';
import { useGalleryStyles } from './useGalleryStyles.styles';

const actions: [React.ReactNode, React.ReactNode] = [
  <Button key="add" appearance="subtle" icon={<GalleryGlyph />} aria-label={strings.actionAdd} />,
  <Button key="more" appearance="subtle" icon={<GalleryGlyph />} aria-label={strings.actionMore} />,
];

/** The title bar plain, with Back and actions, compact, and mirrored. */
export function TitleBarsSection() {
  const classes = useGalleryStyles();
  const back = { backHref: '#/profile/settings/developer/gallery', backLabel: strings.back };
  return (
    <GallerySection title={strings.gallerySections.titleBars}>
      <div className={classes.stack}>
        <TitleBar title={strings.titleBarPlain} />
        <TitleBar title={strings.titleBarFull} actions={actions} {...back} />
        <TitleBar title={strings.titleBarCompact} actions={actions} compact {...back} />
        <TitleBar title={strings.titleBarMirrored} actions={actions} mirrored {...back} />
      </div>
    </GallerySection>
  );
}
