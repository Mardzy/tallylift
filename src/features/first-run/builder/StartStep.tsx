import { Segmented, Button } from '../../../ui';
import { useBuilderContext } from './BuilderContext';
import { startOptions } from './builderSteps';
import { builderStrings as strings } from './strings';
import { useBuilderStyles } from './useBuilderStyles.styles';

/** The first step: your own split, full body, or the example picked on Popular splits. Choosing moves straight on. */
export function StartStep() {
  const from = useBuilderContext(s => s.draft.from);
  const pick = useBuilderContext(s => s.pick);
  const classes = useBuilderStyles();
  return (
    <>
      <Segmented label={strings.startGroup} options={startOptions(from)} value={from ?? ''} onChange={pick} />
      <Button as="a" href="#/splits/~popular" className={classes.link}>
        {strings.popular}
      </Button>
    </>
  );
}
