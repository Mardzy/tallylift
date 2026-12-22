import { RemoveRotationConfirm } from './RemoveRotationConfirm';
import { RotationAdd } from './RotationAdd';
import { RotationIssues } from './RotationIssues';
import { RotationList } from './RotationList';
import { useRotationEditorStyles } from './useRotationEditorStyles.styles';

/** The rotation editor's layout: problems, the entries in order, the add field. */
export function RotationEditorView({ className }: { className?: string | undefined }) {
  const classes = useRotationEditorStyles({ className });
  return (
    <div className={classes.root}>
      <RotationIssues />
      <RotationList />
      <RotationAdd />
      <RemoveRotationConfirm />
    </div>
  );
}
