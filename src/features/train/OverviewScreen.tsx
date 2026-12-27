import { MessageBar, MessageBarBody } from '@fluentui/react-components';
import { EmptyState, IconTile, ListGroup, ListRow, SectionHeader, SkeletonRows, TitleBar } from '../../ui';
import { useSettingsStore } from '../../shared/settings';
import { RuleCards } from './RuleCards';
import { SessionGlyph } from './SessionGlyph';
import { sessionTile } from './sessionTile';
import { strings } from './strings';
import { useOverviewState, type OverviewOptions } from './useOverviewState';
import { useTrainWorkoutStyles } from './useTrainWorkoutStyles.styles';

/** Train's Overview: every exercise of today's session with its progress, and the session rules. Read only. */
export function OverviewScreen({ store, back }: OverviewOptions & { back: string }) {
  const c = useTrainWorkoutStyles({});
  const mirrored = useSettingsStore(s => s.leftHanded);
  const { title, rows, rules, loading, error } = useOverviewState({ store });
  return (
    <main>
      <TitleBar title={strings.overviewTitle} backHref={back} backLabel={strings.overviewBack} mirrored={mirrored} />
      <div className={c.root}>
        {loading && <SkeletonRows count={4} label={strings.loading} />}
        {error && (
          <MessageBar intent="error">
            <MessageBarBody role="alert">{strings.readError(error.message)}</MessageBarBody>
          </MessageBar>
        )}
        {!loading && !error && rows.length === 0 && (
          <EmptyState title={strings.overviewEmpty} text={strings.overviewEmptyText} />
        )}
        {!loading && !error && rows.length > 0 && (
          <>
            <ListGroup header={<SectionHeader>{title}</SectionHeader>}>
              {rows.map(({ row, done, goals }) => (
                <ListRow
                  key={row.id}
                  title={row.name}
                  secondary={goals}
                  trailing={strings.progress({ logged: row.did?.length ?? 0, goals: row.goals.length })}
                  mirrored={mirrored}
                  tile={
                    <IconTile color={done ? 'green' : sessionTile(title)}>
                      <SessionGlyph />
                    </IconTile>
                  }
                />
              ))}
            </ListGroup>
            <RuleCards rules={rules} />
          </>
        )}
      </div>
    </main>
  );
}
