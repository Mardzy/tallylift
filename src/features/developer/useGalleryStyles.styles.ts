import { makeStyles, tokens } from '@fluentui/react-components';
import { tapTarget } from '../../ui';

export const galleryClassNames = { root: 'tl-Gallery' };

export const useGalleryStyles = makeStyles({
  root: { display: 'flex', flexDirection: 'column', rowGap: tokens.spacingVerticalL },
  section: { display: 'flex', flexDirection: 'column' },
  stack: { display: 'flex', flexDirection: 'column', rowGap: tokens.spacingVerticalM },
  tiles: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: tokens.spacingHorizontalL,
    margin: tokens.spacingVerticalNone,
    padding: tokens.spacingHorizontalNone,
    listStyleType: 'none',
  },
  // Fluent's Button is 32 px tall; the 48 px Button is #84. Until then the gallery's own sample button is sized here.
  button: { minHeight: tapTarget, minWidth: tapTarget },
  tile: { display: 'flex', flexDirection: 'column', alignItems: 'center', rowGap: tokens.spacingVerticalXS },
});
