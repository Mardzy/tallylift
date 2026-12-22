import { Body1, Subtitle1 } from '@fluentui/react-components';
import { IconTile } from '../../ui';
import { AiCoachIcon } from './AiCoachIcon';
import { useChatContext } from './ChatContext';
import { SuggestionChips } from './SuggestionChips';
import { emptyChatStrings } from './strings';
import { useEmptyChatStyles } from './useEmptyChatStyles.styles';

/** What the chat shows before the first message: the same on every screen. Needs a key; the no-key state is #131's. */
export function EmptyChat({ className }: { className?: string }) {
  const empty = useChatContext(s => s.items.length === 0);
  const classes = useEmptyChatStyles({ className });
  if (!empty) return null;
  return (
    <div className={classes.root}>
      <IconTile color="green" className={classes.tile}>
        <AiCoachIcon />
      </IconTile>
      <Subtitle1 as="h3">{emptyChatStrings.heading}</Subtitle1>
      <Body1 className={classes.rule}>{emptyChatStrings.confirmRule}</Body1>
      <SuggestionChips className={classes.chips} />
    </div>
  );
}
