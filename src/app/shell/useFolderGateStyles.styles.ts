import { makeStyles, mergeClasses, tokens } from '@fluentui/react-components';

const useStyles = makeStyles({
  bar: { marginBlock: tokens.spacingVerticalS, marginInline: tokens.spacingHorizontalM },
});

export function useFolderGateStyles() {
  return { bar: mergeClasses(useStyles().bar) };
}
