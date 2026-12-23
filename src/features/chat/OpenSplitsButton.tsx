import { Button } from '../../ui';
import { splitCardStrings } from './strings';
import { useOpenSplits } from './useOpenSplits';

/** Open on a started split's line: goes to Splits, where the plan editor takes over. */
export function OpenSplitsButton() {
  const open = useOpenSplits();
  return (
    <Button appearance="transparent" aria-label={splitCardStrings.openNamed} onClick={open}>
      {splitCardStrings.open}
    </Button>
  );
}
