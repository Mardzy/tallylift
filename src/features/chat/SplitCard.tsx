import { Body1, Caption1 } from '@fluentui/react-components';
import { ConfirmCard } from './ConfirmCard';
import type { ChatItem } from './items';
import { SplitSessionList } from './SplitSessionList';
import { splitSummary } from './splitText';
import { splitCardStrings as t } from './strings';
import { useSplitCardStyles } from './useSplitCardStyles.styles';

type Proposal = Extract<ChatItem, { kind: 'proposal' }>;

/**
 * A new split (#178): the confirm card (#176) with every session, its exercises with sets × reps, and the rotation.
 * Apply also makes today the first session and moves the current split to Saved splits, which the card says. Inside a
 * 20-write overflow card (`write_cap`) a split is listed by its title only. A long split scrolls inside the card, so
 * Start this split and Cancel stay in view. Nothing is written until Apply.
 */
export function SplitCard({ item, className }: { item: Proposal; className?: string }) {
  const classes = useSplitCardStyles();
  const { description, first, sessions, rotation } = splitSummary(item.calls[0]?.input, item.units);
  return (
    <ConfirmCard item={item} {...(className !== undefined && { className })}>
      <div role="region" aria-label={t.sessionsLabel} tabIndex={0} className={classes.scroll}>
        {description && <Body1>{description}</Body1>}
        <Caption1>{t.sessionCount({ count: sessions.length })}</Caption1>
        {sessions.map((session, i) => (
          <SplitSessionList key={`${session.name}-${i}`} session={session} />
        ))}
        {rotation && <Body1>{t.rotation({ order: rotation })}</Body1>}
      </div>
      <Caption1>{t.alsoDoes({ first })}</Caption1>
    </ConfirmCard>
  );
}
