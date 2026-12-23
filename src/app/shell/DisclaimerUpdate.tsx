import { disclaimerStrings } from '../../shared/disclaimer';
import { ConfirmDialog } from '../../ui';
import { useDisclaimerUpdateState } from './useDisclaimerUpdateState';

/** On launch, asks again when the Health and safety wording changed since the person agreed to it. */
export function DisclaimerUpdate() {
  const { open, agree, read } = useDisclaimerUpdateState();
  return (
    <ConfirmDialog
      open={open}
      title={disclaimerStrings.updatedTitle}
      text={`${disclaimerStrings.noticeText} ${disclaimerStrings.updatedChanged}`}
      cancelLabel={disclaimerStrings.updatedRead}
      confirmLabel={disclaimerStrings.updatedAgree}
      onCancel={read}
      onConfirm={agree}
    />
  );
}
