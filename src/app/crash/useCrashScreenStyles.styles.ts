import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { contentMaxWidth, diagnosticsMaxHeight } from '../../ui/tokens';

export const crashScreenClassNames = {
  root: 'tl-CrashScreen',
  actions: 'tl-CrashScreen__actions',
  details: 'tl-CrashScreen__details',
};

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalM,
  padding: tokens.spacingHorizontalL,
  maxWidth: contentMaxWidth,
  marginInline: 'auto',
});

const useActionsBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
  rowGap: tokens.spacingVerticalS,
});

const useDetailsBaseClassName = makeResetStyles({
  fontFamily: tokens.fontFamilyMonospace,
  fontSize: tokens.fontSizeBase200,
  whiteSpace: 'pre-wrap',
  overflowWrap: 'anywhere',
  maxHeight: diagnosticsMaxHeight,
  overflowY: 'auto',
  padding: tokens.spacingHorizontalM,
  borderRadius: tokens.borderRadiusMedium,
  backgroundColor: tokens.colorNeutralBackground3,
  marginBlock: tokens.spacingVerticalNone,
});

export function useCrashScreenStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  const actions = useActionsBaseClassName();
  const details = useDetailsBaseClassName();
  return {
    root: mergeClasses(crashScreenClassNames.root, root, props.className),
    actions: mergeClasses(crashScreenClassNames.actions, actions),
    details: mergeClasses(crashScreenClassNames.details, details),
  };
}
