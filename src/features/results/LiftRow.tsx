import { Badge } from '@fluentui/react-components';
import type { ReviewLift } from '../../../lib/types';
import { IconTile, ListRow } from '../../ui';
import { tileFor } from './resultsModel';
import { ResultsGlyph } from './ResultsGlyph';
import { trendTone } from './reviewModel';
import { strings } from './strings';

/** One exercise of the review: its name, set 1 first and latest, and the trend (none for a lift done once). */
export function LiftRow({ lift, mirrored }: { lift: ReviewLift; mirrored: boolean }) {
  const { trend } = lift;
  return (
    <ListRow
      title={lift.name}
      secondary={strings.liftSecondary({
        tag: [lift.kit, lift.side].filter(Boolean).join(' '),
        times: lift.times,
        first: trend === 'once' ? null : strings.setOn(lift.first),
        latest: strings.setOn(lift.latest),
      })}
      tile={
        <IconTile color={tileFor(lift.session)}>
          <ResultsGlyph kind="session" />
        </IconTile>
      }
      trailing={
        trend === 'once' ? undefined : (
          <Badge appearance="tint" color={trendTone(trend)}>
            {strings.trend[trend]}
          </Badge>
        )
      }
      mirrored={mirrored}
    />
  );
}
