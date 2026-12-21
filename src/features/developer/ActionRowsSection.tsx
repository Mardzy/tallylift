import { Body1 } from '@fluentui/react-components';
import { ActionRow, Button } from '../../ui';
import { GallerySection } from './GallerySection';
import { strings } from './strings';
import { useGalleryStyles } from './useGalleryStyles.styles';

const cancel = <Button>{strings.actionRowCancel}</Button>;
const save = <Button appearance="primary">{strings.actionRowSave}</Button>;

/** An action row with two buttons, one with a long label, and mirrored, each under a line of content. */
export function ActionRowsSection() {
  const classes = useGalleryStyles();
  return (
    <GallerySection title={strings.gallerySections.actionRows}>
      <div className={classes.stack}>
        <div>
          <Body1 as="p" className={classes.flush}>
            {strings.actionRowIntro}
          </Body1>
          <ActionRow secondary={cancel} primary={save} />
        </div>
        <div>
          <Body1 as="p" className={classes.flush}>
            {strings.actionRowLongIntro}
          </Body1>
          <ActionRow primary={<Button appearance="primary">{strings.actionRowLong}</Button>} />
        </div>
        <div>
          <Body1 as="p" className={classes.flush}>
            {strings.actionRowMirroredIntro}
          </Body1>
          <ActionRow mirrored secondary={cancel} primary={save} />
        </div>
      </div>
    </GallerySection>
  );
}
