import { makeResetStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { iconTileSize } from '../tokens';

export const iconTileClassNames = { root: 'tl-IconTile' };

const useRootBaseClassName = makeResetStyles({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: '0',
  width: iconTileSize,
  height: iconTileSize,
  borderRadius: tokens.borderRadiusCircular,
  backgroundColor: tokens.colorBrandBackground2,
  color: tokens.colorBrandForeground1,
  fontSize: tokens.fontSizeBase400,
});

export function useIconTileStyles(props: { className?: string | undefined }) {
  return mergeClasses(iconTileClassNames.root, useRootBaseClassName(), props.className);
}
