import { Body1 } from '@fluentui/react-components';
import { Button, ConfirmDialog, Sheet } from '../../ui';
import { GallerySection } from './GallerySection';
import type { GalleryState } from './useGalleryState';
import { strings } from './strings';
import { useGalleryStyles } from './useGalleryStyles.styles';

/** A sheet, and a plain and a danger confirm dialog, each opened by a button. */
export function SheetsSection({ state }: { state: GalleryState }) {
  const classes = useGalleryStyles();
  const { sheetOpen, setSheetOpen, openSheet, closeSheet, confirm, openPlain, openDanger, closeConfirm } = state;
  return (
    <GallerySection title={strings.gallerySections.sheets}>
      <div className={classes.wrap}>
        <Button onClick={openSheet}>{strings.sheetOpen}</Button>
        <Button onClick={openPlain}>{strings.confirmOpen}</Button>
        <Button onClick={openDanger}>{strings.confirmDangerOpen}</Button>
      </div>
      <Sheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title={strings.sheetTitle}
        actions={{
          secondary: <Button onClick={closeSheet}>{strings.confirmCancel}</Button>,
          primary: (
            <Button appearance="primary" onClick={closeSheet}>
              {strings.sheetDone}
            </Button>
          ),
        }}
      >
        <Body1>{strings.sheetText}</Body1>
      </Sheet>
      <ConfirmDialog
        open={confirm === 'plain'}
        title={strings.confirmTitle}
        text={strings.confirmText}
        cancelLabel={strings.confirmCancel}
        confirmLabel={strings.confirmConfirm}
        onConfirm={closeConfirm}
        onCancel={closeConfirm}
      />
      <ConfirmDialog
        danger
        open={confirm === 'danger'}
        title={strings.confirmDangerTitle}
        text={strings.confirmDangerText}
        cancelLabel={strings.confirmCancel}
        confirmLabel={strings.confirmDelete}
        onConfirm={closeConfirm}
        onCancel={closeConfirm}
      />
    </GallerySection>
  );
}
