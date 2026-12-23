import { ActionRow, Button } from '../../../ui';
import { useBuilderContext } from './BuilderContext';
import { builderStrings as strings } from './strings';
import { useBuilderStyles } from './useBuilderStyles.styles';

/**
 * Save and exit keeps the draft, Discard draft asks first. From the second step Back and Next come under them.
 * The check step's save button comes with that step.
 */
export function BuilderActions() {
  const step = useBuilderContext(s => s.draft.step);
  const home = useBuilderContext(s => s.home);
  const canNext = useBuilderContext(s => s.canNext);
  const mirrored = useBuilderContext(s => s.mirrored);
  const askDiscard = useBuilderContext(s => s.askDiscard);
  const back = useBuilderContext(s => s.back);
  const next = useBuilderContext(s => s.next);
  const classes = useBuilderStyles();
  return (
    <div className={classes.footer}>
      <ActionRow
        mirrored={mirrored}
        secondary={<Button onClick={askDiscard}>{strings.discard}</Button>}
        primary={
          <Button as="a" href={home}>
            {strings.saveAndExit}
          </Button>
        }
      />
      {step !== 'start' && (
        <ActionRow
          mirrored={mirrored}
          secondary={<Button onClick={back}>{strings.back}</Button>}
          primary={
            <Button appearance="primary" disabled={!canNext} onClick={next}>
              {strings.next}
            </Button>
          }
        />
      )}
    </div>
  );
}
