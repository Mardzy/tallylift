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
  // Fluent's Switch is shorter than a thumb target; the gallery's sample switch is sized here.
  button: { minHeight: tapTarget, minWidth: tapTarget },
  flush: { display: 'block', margin: tokens.spacingVerticalNone },
  wrap: { display: 'flex', flexWrap: 'wrap', gap: tokens.spacingHorizontalM },
  tile: { display: 'flex', flexDirection: 'column', alignItems: 'center', rowGap: tokens.spacingVerticalXS },
});
