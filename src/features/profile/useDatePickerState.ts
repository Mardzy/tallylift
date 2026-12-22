import * as React from 'react';

/** The device's date picker behind a button: `open` shows it, or focuses its input where the WebView can't. */
export function useDatePickerState() {
  const picker = React.useRef<HTMLInputElement>(null);
  const open = React.useCallback(() => {
    try {
      picker.current?.showPicker();
    } catch {
      picker.current?.focus();
    }
  }, []);
  return { picker, open };
}
