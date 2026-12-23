import { Body1, Caption1 } from '@fluentui/react-components';
import { actionText } from './actionText';
import { CheckIcon } from './CheckIcon';
import type { ChatItem } from './items';
import { actionStrings } from './strings';
import { OpenSplitsButton } from './OpenSplitsButton';
import { UndoButton } from './UndoButton';
import { useActionLineStyles } from './useActionLineStyles.styles';

/**
 * One write the AI coach applied: a tick, what changed (before → after for an edit) and Undo, named for the change.
 * After Undo it becomes the Undone line: struck through, "Undone", no button. A write that changed nothing has
 * nothing to undo, so it has no button. Each line is a status the screen reader announces (#175).
 */
export function ActionLine({ item, className }: { item: Extract<ChatItem, { kind: 'action' }>; className?: string }) {
  const { text, undoName } = actionText(item);
  const classes = useActionLineStyles({ undone: item.undone, stacked: item.tool === 'create_split', className });
  return (
    <div role="status" className={classes.root}>
      <CheckIcon className={classes.icon} />
      <div className={classes.body}>
        {item.undone ? (
          <del>
            <Body1>{text}</Body1>
          </del>
        ) : (
          <Body1>{text}</Body1>
        )}
        {item.undoError && (
          <Caption1 className={classes.note}>
            {item.undoError === 'stale' ? actionStrings.undoStale : actionStrings.undoFailed}
          </Caption1>
        )}
      </div>
      {item.undone ? (
        <Caption1 className={classes.label}>
          {item.already ? actionStrings.alreadyUndone : actionStrings.undone}
        </Caption1>
      ) : (
        <div className={classes.buttons}>
          {item.tool === 'create_split' && <OpenSplitsButton />}
          {item.action !== null && <UndoButton action={item.action} what={undoName} />}
        </div>
      )}
    </div>
  );
}
