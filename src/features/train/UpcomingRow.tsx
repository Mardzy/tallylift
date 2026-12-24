import * as React from 'react';
import { formatDate } from '../../../lib/dates';
import { Button } from '../../ui';
import { strings } from './strings';
import type { UpcomingPlan } from './upcoming';
import { useTrainHomeStyles } from './useTrainHomeStyles.styles';

/** One plan ahead: its day and session, and the button that changes the day. */
export function UpcomingRow({ plan, onChange }: { plan: UpcomingPlan; onChange: (plan: UpcomingPlan) => void }) {
  const c = useTrainHomeStyles();
  const day = formatDate(plan.date);
  const change = React.useCallback(() => onChange(plan), [onChange, plan]);
  return (
    <li className={c.upcomingRow}>
      <span className={c.upcomingLabel}>
        {day}
        {plan.session && <span className={c.muted}>{strings.upcomingJoin + plan.session}</span>}
      </span>
      <Button
        appearance="subtle"
        aria-label={strings.upcomingChange({ session: plan.session, date: day })}
        onClick={change}
      >
        {strings.upcomingChangeLabel}
      </Button>
    </li>
  );
}
