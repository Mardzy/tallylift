import { MessageBar, MessageBarActions, MessageBarBody } from '@fluentui/react-components';
import type { ChatItem } from './items';
import { CandidateButton } from './CandidateButton';
import { NoticeButton } from './NoticeButton';
import { noticeText } from './noticeText';
import { noticeFor } from './notices';
import { errorStrings } from './strings';
import { useChatNoticeStyles } from './useChatNoticeStyles.styles';

/** One way the AI coach couldn't answer, as a message bar in the transcript with the way forward (#131). */
export function ChatNotice({ item }: { item: ChatItem }) {
  const spec = noticeFor(item);
  const classes = useChatNoticeStyles({});
  if (!spec) return null;
  const candidates = item.kind === 'failed' ? item.candidates : undefined;
  return (
    <div className={classes.root}>
      <MessageBar
        intent={spec.intent}
        role={spec.intent === 'error' ? 'alert' : 'status'}
        layout={candidates ? 'multiline' : 'auto'}
      >
        <MessageBarBody>
          {noticeText(item)}
          {candidates && (
            <div className={classes.picks}>
              <span>{errorStrings.notFoundPick}</span>
              {candidates.map(name => (
                <CandidateButton key={name} name={name} />
              ))}
            </div>
          )}
        </MessageBarBody>
        {spec.action && (
          <MessageBarActions>
            <NoticeButton action={spec.action} />
          </MessageBarActions>
        )}
      </MessageBar>
    </div>
  );
}
