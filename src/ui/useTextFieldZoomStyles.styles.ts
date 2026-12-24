import { makeStaticStyles, tokens } from '@fluentui/react-components';

/**
 * iOS Safari zooms the page when a text field under 16 px gets focus, and leaves it zoomed (#682). Fluent's fields are
 * 14 px, so on a touch screen every field is at least `fontSizeBase400` (16 px). The `[class]` bump beats the single class
 * Fluent sets the size with, so one rule covers every screen. Pinch zoom stays on: the viewport meta is not touched.
 */
export const textFieldZoomRules = {
  '@media (pointer: coarse)': {
    'input[class], textarea[class], select[class]': { fontSize: tokens.fontSizeBase400 },
  },
};

export const useTextFieldZoomStyles = makeStaticStyles(textFieldZoomRules);
