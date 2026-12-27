import { Caption1, mergeClasses } from '@fluentui/react-components';
import { Button, ConfirmDialog, IconTile, ListGroup, ListRow, SectionHeader } from '../../ui';
import { CoachGlyph } from './CoachGlyph';
import { CoachKeyGroup } from './CoachKeyGroup';
import { ModelPicker } from './ModelPicker';
import { SpendGroup } from './SpendGroup';
import { strings } from './strings';
import { useCoachScreenState } from './useCoachScreenState';
import { coachScreenClassNames, useCoachScreenRootStyles, useCoachScreenStyles } from './useCoachScreenStyles.styles';

/** AI coach settings, at #/more/coach: status, the API key, the model, and About. */
export function CoachScreen({ className }: { className?: string }) {
  const state = useCoachScreenState();
  const root = useCoachScreenRootStyles();
  const classes = useCoachScreenStyles();
  return (
    <div className={mergeClasses(coachScreenClassNames.root, root, className)}>
      <ListGroup>
        <ListRow
          title={state.statusTitle}
          secondary={state.statusText}
          mirrored={state.mirrored}
          tile={
            <IconTile color="purple">
              <CoachGlyph name="sparkle" />
            </IconTile>
          }
        />
      </ListGroup>
      {!state.hasKey && (
        <Button as="a" href="#/more/coach/about" appearance="primary">
          {strings.setUp}
        </Button>
      )}
      {state.hasKey && <CoachKeyGroup mirrored={state.mirrored} onRemove={state.askRemove} />}
      <section>
        <SectionHeader>{strings.modelHeader}</SectionHeader>
        <ModelPicker value={state.model} onChange={state.chooseModel} />
      </section>
      {state.spend && <SpendGroup {...state.spend} mirrored={state.mirrored} />}
      <ListGroup header={<SectionHeader>{strings.helpHeader}</SectionHeader>}>
        <ListRow
          title={strings.aboutRow}
          secondary={strings.aboutRowHint}
          href="#/more/coach/about"
          mirrored={state.mirrored}
          tile={
            <IconTile color="pink">
              <CoachGlyph name="info" />
            </IconTile>
          }
        />
      </ListGroup>
      <Caption1 className={classes.secondary}>{strings.separate}</Caption1>
      <ConfirmDialog
        open={state.confirmOpen}
        title={strings.removeTitle}
        text={strings.removeText}
        cancelLabel={strings.removeCancel}
        confirmLabel={strings.removeConfirm}
        onConfirm={state.remove}
        onCancel={state.cancelRemove}
        danger
        mirrored={state.mirrored}
      />
    </div>
  );
}
