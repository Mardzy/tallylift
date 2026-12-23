import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, Body1 } from '@fluentui/react-components';
import type { Template } from '../../../../lib/templates';
import { popularStrings as strings } from './strings';
import { usePopularStyles } from './usePopularStyles.styles';

/** What one example is for: the muscles it trains, who it may suit, what to keep in mind, and the Advanced note behind a fold. */
export function SplitGuide({ guide }: { guide: Template['guide'] }) {
  const classes = usePopularStyles();
  return (
    <div className={classes.facts}>
      <Body1>
        <strong>{strings.muscles}</strong> {guide.muscles}
      </Body1>
      <Body1>
        <strong>{strings.suits}</strong> {guide.suits}
      </Body1>
      <Body1>
        <strong>{strings.consider}</strong> {guide.consider}
      </Body1>
      <Accordion collapsible>
        <AccordionItem value="advanced">
          <AccordionHeader expandIconPosition="end" button={{ className: classes.header }}>
            <span className={classes.advanced}>{strings.advanced}</span>
          </AccordionHeader>
          <AccordionPanel>
            <Body1>{guide.advanced}</Body1>
          </AccordionPanel>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
