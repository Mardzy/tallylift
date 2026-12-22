import { MessageBar, MessageBarBody } from '@fluentui/react-components';
import { RotationEditor } from '../../../shared/plan-editor';
import { Button } from '../../../ui';
import { useBuilderContext } from './BuilderContext';
import { RemoveSessionDialog } from './RemoveSessionDialog';
import { SessionBlock } from './SessionBlock';
import { SplitNameField } from './SplitNameField';
import { builderStrings as strings } from './strings';
import { useBuilderStyles } from './useBuilderStyles.styles';

/** The third step: the split's name, each session with its exercises, the rotation, and what still needs fixing. */
export function EditStep() {
  const plan = useBuilderContext(s => s.edit.plan);
  const keys = useBuilderContext(s => s.edit.sessionKeys);
  const mirrored = useBuilderContext(s => s.mirrored);
  const hasProblems = useBuilderContext(s => s.edit.hasProblems);
  const setRotation = useBuilderContext(s => s.edit.setRotation);
  const add = useBuilderContext(s => s.edit.add);
  const classes = useBuilderStyles();
  if (!plan) return null;
  return (
    <>
      <SplitNameField />
      {plan.sessions.map((_, index) => (
        <SessionBlock key={keys[index] ?? index} index={index} />
      ))}
      <Button onClick={add}>{strings.addSession}</Button>
      <RotationEditor
        rotation={plan.rotation}
        onChange={setRotation}
        sessionNames={plan.sessions.map(s => s.name)}
        mirrored={mirrored}
        className={classes.block}
      />
      {hasProblems && (
        <MessageBar intent="warning" role="status">
          <MessageBarBody>{strings.fixToContinue}</MessageBarBody>
        </MessageBar>
      )}
      <RemoveSessionDialog />
    </>
  );
}
