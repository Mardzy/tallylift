import { AccordionHeader, AccordionItem, AccordionPanel, Body1, Subtitle2 } from '@fluentui/react-components';
import * as React from 'react';
import type { Template } from '../../../../lib/templates';
import { Button } from '../../../ui';
import { usePopularContext } from './PopularContext';
import { SplitGuide } from './SplitGuide';
import { popularStrings as strings } from './strings';
import { usePopularStyles } from './usePopularStyles.styles';

/** One example split: its name and one line, folded; open, its guide and the button that copies it into the builder. */
export function SplitCard({ template }: { template: Template }) {
  const choose = usePopularContext(s => s.select);
  const classes = usePopularStyles();
  const select = React.useCallback(() => choose(template.id), [choose, template.id]);
  return (
    <AccordionItem value={template.id} className={classes.card}>
      <AccordionHeader size="extra-large" expandIconPosition="end" button={{ className: classes.header }}>
        <span className={classes.headerText}>
          <Subtitle2>{template.name}</Subtitle2>
          <Body1 className={classes.short}>{template.guide.short}</Body1>
        </span>
      </AccordionHeader>
      <AccordionPanel>
        <SplitGuide guide={template.guide} />
        <Button
          appearance="primary"
          className={classes.select}
          aria-label={strings.select({ name: template.name })}
          onClick={select}
        >
          {strings.select({ name: template.name })}
        </Button>
      </AccordionPanel>
    </AccordionItem>
  );
}
