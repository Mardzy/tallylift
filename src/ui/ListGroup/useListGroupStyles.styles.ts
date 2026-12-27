import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';

export const listGroupClassNames = { root: 'tl-ListGroup', surface: 'tl-ListGroup__surface' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  flexDirection: 'column',
});

const useSurfaceBaseClassName = makeResetStyles({
  margin: tokens.spacingVerticalNone,
  padding: tokens.spacingHorizontalNone,
  listStyleType: 'none',
  overflow: 'hidden',
  backgroundColor: tokens.colorNeutralCardBackground,
  borderRadius: tokens.borderRadius2XLarge,
  borderTopWidth: tokens.strokeWidthThin,
  borderRightWidth: tokens.strokeWidthThin,
  borderBottomWidth: tokens.strokeWidthThin,
  borderLeftWidth: tokens.strokeWidthThin,
  borderTopStyle: 'solid',
  borderRightStyle: 'solid',
  borderBottomStyle: 'solid',
  borderLeftStyle: 'solid',
  borderTopColor: tokens.colorNeutralStroke2,
  borderRightColor: tokens.colorNeutralStroke2,
  borderBottomColor: tokens.colorNeutralStroke2,
  borderLeftColor: tokens.colorNeutralStroke2,
  boxShadow: 'none',
});

export function useListGroupStyles(props: { className?: string | undefined }) {
  const root = useRootBaseClassName();
  const surface = useSurfaceBaseClassName();
  return {
    root: mergeClasses(listGroupClassNames.root, root, props.className),
    surface: mergeClasses(listGroupClassNames.surface, surface),
  };
}
