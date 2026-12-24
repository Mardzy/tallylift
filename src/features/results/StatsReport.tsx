import { Accordion, AccordionHeader, AccordionItem, AccordionPanel } from '@fluentui/react-components';
import { showKgText } from '../../../lib/units';
import { useReviewContext } from './reviewContext';
import { strings } from './strings';
import { useReviewStyles } from './useReviewStyles.styles';

/** The stats report, verbatim, folded away until asked for. Nothing when the review has none. */
export function StatsReport() {
  const report = useReviewContext(s => s.review?.report ?? '');
  const units = useReviewContext(s => s.units);
  const classes = useReviewStyles();
  if (!report) return null;
  return (
    <Accordion collapsible className={classes.reportAccordion}>
      <AccordionItem value="report">
        <AccordionHeader button={{ className: classes.reportButton }}>{strings.report}</AccordionHeader>
        <AccordionPanel>
          <pre className={classes.pre}>{showKgText(report, units)}</pre>
        </AccordionPanel>
      </AccordionItem>
    </Accordion>
  );
}
