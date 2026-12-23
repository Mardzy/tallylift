import { Accordion, Body1 } from '@fluentui/react-components';
import { Button, TitleBar } from '../../../ui';
import { usePopularContext } from './PopularContext';
import { ReplaceDialog } from './ReplaceDialog';
import { SplitCard } from './SplitCard';
import { popularStrings as strings } from './strings';
import { usePopularStyles } from './usePopularStyles.styles';

/** The guide's screen: title, lead, the way back to the builder, and one card per example. */
export function PopularBody() {
  const templates = usePopularContext(s => s.templates);
  const mirrored = usePopularContext(s => s.mirrored);
  const parent = usePopularContext(s => s.parent);
  const classes = usePopularStyles({ mirrored });
  return (
    <main>
      <TitleBar
        title={strings.title}
        mirrored={mirrored}
        {...(parent !== null && { backHref: parent, backLabel: strings.up })}
      />
      <div className={classes.root}>
        <Body1 className={classes.lead}>{strings.lead}</Body1>
        <Button as="a" href="#/build">
          {strings.back}
        </Button>
        <Accordion multiple collapsible>
          {templates.map(t => (
            <SplitCard key={t.id} template={t} />
          ))}
        </Accordion>
      </div>
      <ReplaceDialog />
    </main>
  );
}
