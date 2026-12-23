import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  Body1,
  Caption1,
  Subtitle2,
} from '@fluentui/react-components';
import { disclaimerSections } from './sections';
import { strings } from './strings';
import { useDisclaimerNoticeStyles } from './useDisclaimerNoticeStyles.styles';

/** The short health and liability notice for the welcome screen, with the full text to read before Get started, which is the agreement. */
export function DisclaimerNotice({ className }: { className?: string }) {
  const classes = useDisclaimerNoticeStyles({ className });
  return (
    <section className={classes.root} aria-label={strings.noticeTitle}>
      <Subtitle2 as="h2">{strings.noticeTitle}</Subtitle2>
      <Body1>{strings.noticeText}</Body1>
      <Caption1>{strings.noticeAgree}</Caption1>
      <Accordion collapsible>
        <AccordionItem value="full">
          <AccordionHeader button={{ className: classes.header }}>{strings.readFull}</AccordionHeader>
          <AccordionPanel>
            {disclaimerSections.map(({ heading, text }) => (
              <div key={heading} className={classes.section}>
                <Subtitle2 as="h3">{heading}</Subtitle2>
                <Body1>{text}</Body1>
              </div>
            ))}
          </AccordionPanel>
        </AccordionItem>
      </Accordion>
    </section>
  );
}
