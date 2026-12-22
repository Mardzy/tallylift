import { Body1, Caption1, Subtitle2 } from '@fluentui/react-components';
import { strings } from './strings';
import { useDisclaimerNoticeStyles } from './useDisclaimerNoticeStyles.styles';

/** The short health and liability notice for the welcome screen. Get started is the agreement. */
export function DisclaimerNotice({ className }: { className?: string }) {
  const classes = useDisclaimerNoticeStyles({ className });
  return (
    <section className={classes.root} aria-label={strings.noticeTitle}>
      <Subtitle2 as="h2">{strings.noticeTitle}</Subtitle2>
      <Body1>{strings.noticeText}</Body1>
      <Caption1>{strings.noticeAgree}</Caption1>
    </section>
  );
}
