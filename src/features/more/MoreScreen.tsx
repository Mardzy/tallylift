import { TitleBar } from '../../ui';
import { UpdateRow } from './UpdateRow';
import { MoreGroupList } from './MoreGroupList';
import { strings } from './strings';
import { useMoreState } from './useMoreState';
import { useMoreStyles } from './useMoreStyles.styles';

/** More, at #/more: every screen that isn't Train or Results, in three groups. Under 1024 px only: the sidebar lists the same rows. */
export function MoreScreen({ className }: { className?: string }) {
  const { groups, counts, mirrored, update } = useMoreState();
  const classes = useMoreStyles({ className });
  return (
    <main>
      <TitleBar title={strings.title} mirrored={mirrored} />
      <div className={classes.root}>
        {update && <UpdateRow update={update} mirrored={mirrored} />}
        {groups.map(group => (
          <MoreGroupList key={group.id} group={group} counts={counts} mirrored={mirrored} />
        ))}
      </div>
    </main>
  );
}
