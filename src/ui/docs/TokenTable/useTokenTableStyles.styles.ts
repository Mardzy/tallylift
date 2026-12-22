import { makeStyles, tokens } from '@fluentui/react-components';
import { probeProperty } from './useResolvedValue';

export const useTokenTableStyles = makeStyles({
  value: { display: 'flex', alignItems: 'center', columnGap: tokens.spacingHorizontalS, minWidth: '0' },
  swatch: {
    flexShrink: '0',
    width: tokens.spacingHorizontalXXL,
    height: tokens.spacingVerticalXXL,
    borderRadius: tokens.borderRadiusMedium,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke1}`,
    backgroundColor: `var(${probeProperty})`,
  },
  code: { fontFamily: tokens.fontFamilyMonospace, overflowWrap: 'anywhere', minWidth: '0' },
});
