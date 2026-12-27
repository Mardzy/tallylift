import { Body1, Caption1, mergeClasses } from '@fluentui/react-components';
import { ExternalLink } from '../../shared/external-link';
import { ListGroup, ListRow, SectionHeader } from '../../ui';
import { links } from './links';
import { strings } from './strings';
import { useCoachScreenStyles } from './useCoachScreenStyles.styles';

export interface SpendGroupProps {
  month: number;
  total: number;
  since: string | null;
  mirrored: boolean;
}

/** What the AI coach has cost on this device (#977): this month and in total, and where the real figures are. */
export function SpendGroup({ month, total, since, mirrored }: SpendGroupProps) {
  const classes = useCoachScreenStyles();
  return (
    <section>
      <ListGroup header={<SectionHeader>{strings.spendHeader}</SectionHeader>}>
        <ListRow title={strings.spendMonth} mirrored={mirrored} trailing={<Body1>{strings.usd(month)}</Body1>} />
        <ListRow
          title={strings.spendSince({ day: since })}
          mirrored={mirrored}
          trailing={<Body1>{strings.usd(total)}</Body1>}
        />
      </ListGroup>
      <Caption1 as="p" className={mergeClasses(classes.secondary, classes.note)}>
        {strings.spendNote} <ExternalLink href={links.credits}>{strings.spendConsole}</ExternalLink>
      </Caption1>
    </section>
  );
}
