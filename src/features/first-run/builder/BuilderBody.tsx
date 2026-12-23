import { Subtitle1 } from '@fluentui/react-components';
import { TitleBar } from '../../../ui';
import { useBuilderContext } from './BuilderContext';
import { BuilderActions } from './BuilderActions';
import { CheckStep } from './CheckStep';
import { DiscardDialog } from './DiscardDialog';
import { EditStep } from './EditStep';
import { SessionsStep } from './SessionsStep';
import { StartConfirmDialog } from './StartConfirmDialog';
import { StartStep } from './StartStep';
import { builderStrings as strings } from './strings';
import { useBuilderStyles } from './useBuilderStyles.styles';

/** The builder's screen: title, which step it is, that step, and the actions. */
export function BuilderBody() {
  const step = useBuilderContext(s => s.draft.step);
  const progress = useBuilderContext(s => s.progress);
  const mirrored = useBuilderContext(s => s.mirrored);
  const parent = useBuilderContext(s => s.parent);
  const classes = useBuilderStyles({ mirrored });
  return (
    <main>
      <TitleBar
        title={strings.title}
        mirrored={mirrored}
        {...(parent !== null && { backHref: parent, backLabel: strings.up })}
      />
      <div className={classes.root}>
        <Subtitle1 as="h2">{strings.lead[step]}</Subtitle1>
        <span className={classes.step}>{strings.step(progress)}</span>
        {step === 'start' && <StartStep />}
        {step === 'sessions' && <SessionsStep />}
        {step === 'edit' && <EditStep />}
        {step === 'check' && <CheckStep />}
        <BuilderActions />
      </div>
      <DiscardDialog />
      <StartConfirmDialog />
    </main>
  );
}
