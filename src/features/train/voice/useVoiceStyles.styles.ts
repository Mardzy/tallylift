import { makeResetStyles, makeStyles, tokens } from '@fluentui/react-components';
import { tapTarget } from '../../../ui';

const useRoot = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalL,
  padding: `${tokens.spacingVerticalL} ${tokens.spacingHorizontalL}`,
});

const useParts = makeStyles({
  controls: { display: 'flex', flexDirection: 'column', rowGap: tokens.spacingVerticalM },
  // Big enough to hit without looking.
  mic: { minHeight: `calc(${tapTarget} * 3)` },
});

export function useVoiceStyles() {
  return { root: useRoot(), ...useParts() };
}
