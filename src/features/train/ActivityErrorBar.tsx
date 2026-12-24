import { MessageBar, MessageBarBody } from '@fluentui/react-components';

/** Why a delete or an Undo of an activity failed. */
export function ActivityErrorBar({ message }: { message: string }) {
  return (
    <MessageBar intent="error">
      <MessageBarBody role="alert">{message}</MessageBarBody>
    </MessageBar>
  );
}
