import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { splitCardMaxHeight } from '../../ui/tokens';

export const splitCardClassNames = {
  scroll: 'tl-SplitCard__scroll',
  session: 'tl-SplitCard__session',
  name: 'tl-SplitCard__name',
  exercises: 'tl-SplitCard__exercises',
};

const useScrollStyles = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  gap: tokens.spacingVerticalS,
  boxSizing: 'border-box',
  width: '100%',
  maxHeight: splitCardMaxHeight,
  overflowY: 'auto',
  overscrollBehavior: 'contain',
  overflowWrap: 'anywhere',
});

const useSessionStyles = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  gap: tokens.spacingVerticalXXS,
});

const useNameStyles = makeResetStyles({ margin: tokens.spacingVerticalNone });

const useExercisesStyles = makeResetStyles({
  margin: tokens.spacingVerticalNone,
  padding: tokens.spacingHorizontalNone,
  listStyleType: 'none',
  color: tokens.colorNeutralForeground2,
});

export function useSplitCardStyles() {
  return {
    scroll: mergeClasses(splitCardClassNames.scroll, useScrollStyles()),
    session: mergeClasses(splitCardClassNames.session, useSessionStyles()),
    name: mergeClasses(splitCardClassNames.name, useNameStyles()),
    exercises: mergeClasses(splitCardClassNames.exercises, useExercisesStyles()),
  };
}
