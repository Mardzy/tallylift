import { ActionRow, Button } from '../../../ui';
import { useBuilderContext } from './BuilderContext';
import { builderStrings as strings } from './strings';
import { useBuilderStyles } from './useBuilderStyles.styles';

/**
 * Save and exit keeps the draft, Discard draft asks first. From the second step Back and Next come above them.
 * On the check step the main button is Start this split.
 */
export function BuilderActions() {
  const step = useBuilderContext(s => s.draft.step);
  const home = useBuilderContext(s => s.home);
  const exit = useBuilderContext(s => s.exit);
  const canNext = useBuilderContext(s => s.canNext);
  const mirrored = useBuilderContext(s => s.mirrored);
  const askDiscard = useBuilderContext(s => s.askDiscard);
  const back = useBuilderContext(s => s.back);
  const next = useBuilderContext(s => s.next);
  const start = useBuilderContext(s => s.finish.start);
  const busy = useBuilderContext(s => s.finish.busy);
  const checking = useBuilderContext(s => s.finish.checking);
  const problems = useBuilderContext(s => s.edit.hasProblems);
  const classes = useBuilderStyles();
  return (
    <div className={classes.footer}>
      {step !== 'start' && (
        <ActionRow
          mirrored={mirrored}
          secondary={<Button onClick={back}>{strings.back}</Button>}
          primary={
            step === 'check' ? (
              <Button appearance="primary" disabled={busy || checking || problems} onClick={start}>
                {busy ? strings.saving : strings.startSplit}
              </Button>
            ) : (
              <Button appearance="primary" disabled={!canNext} onClick={next}>
                {strings.next}
              </Button>
            )
          }
        />
      )}
      <ActionRow
        mirrored={mirrored}
        secondary={<Button onClick={askDiscard}>{strings.discard}</Button>}
        primary={
          <Button as="a" href={home} onClick={exit}>
            {strings.saveAndExit}
          </Button>
        }
      />
    </div>
  );
}
