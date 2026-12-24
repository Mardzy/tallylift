import { Badge, Body1, Card, Subtitle2 } from '@fluentui/react-components';
import { showKgText } from '../../../lib/units';
import { SectionHeader } from '../../ui';
import { useReviewContext } from './reviewContext';
import { decisionTone } from './reviewModel';
import { strings } from './strings';
import { useReviewStyles } from './useReviewStyles.styles';

/** The numbered programme changes: point or structural, why, and what was decided. Nothing here changes the programme. */
export function ProposalList() {
  const proposals = useReviewContext(s => s.review?.proposals ?? []);
  const units = useReviewContext(s => s.units);
  const classes = useReviewStyles();
  return (
    <section className={classes.section}>
      <SectionHeader>{strings.proposals}</SectionHeader>
      {proposals.length === 0 && <Body1>{strings.noProposals}</Body1>}
      <div className={classes.proposals}>
        {proposals.map((p, i) => (
          <Card key={i} appearance="outline" className={classes.proposal}>
            <div className={classes.proposalTop}>
              <Subtitle2>{i + 1}</Subtitle2>
              <Badge appearance="outline" color={p.kind === 'structural' ? 'important' : 'informative'}>
                {p.kind === 'structural' ? strings.structural : strings.point}
              </Badge>
              <Badge appearance="tint" color={decisionTone(p.decision)}>
                {p.decision}
              </Badge>
            </div>
            <Subtitle2 as="h3">{showKgText(p.change, units)}</Subtitle2>
            {p.why && <Body1 className={classes.why}>{showKgText(p.why, units)}</Body1>}
          </Card>
        ))}
      </div>
    </section>
  );
}
