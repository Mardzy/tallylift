import { makeResetStyles, makeStaticStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { contentMaxWidth } from '../../ui';

export const setupFrameClassNames = { root: 'tl-SetupFrame', column: 'tl-SetupFrame__column' };

/** Page resets the shell gives every screen: no default margin, and padding inside a box's width. */
export const useSetupFrameGlobalStyles = makeStaticStyles({
  '*': { boxSizing: 'border-box' },
  'html, body': { margin: '0' },
});

const useRootBaseClassName = makeResetStyles({
  minHeight: '100dvh',
  backgroundColor: tokens.colorNeutralBackground3,
  color: tokens.colorNeutralForeground1,
  fontFamily: tokens.fontFamilyBase,
});

const useColumnBaseClassName = makeResetStyles({
  maxWidth: contentMaxWidth,
  marginInline: 'auto',
});

export function useSetupFrameStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  const column = useColumnBaseClassName();
  return {
    root: mergeClasses(setupFrameClassNames.root, root, props.className),
    column: mergeClasses(setupFrameClassNames.column, column),
  };
}
