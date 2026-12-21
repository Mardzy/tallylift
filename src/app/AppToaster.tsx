import { FluentProvider } from '@fluentui/react-components';
import { sessionTheme } from '../theme';
import useDarkMode from '../useDarkMode';
import { ToasterBridge } from './ToasterBridge';

/** The app's toasts, in the app's theme (screens each wrap themselves in their own provider, so the Toaster needs one). */
export function AppToaster() {
  const dark = useDarkMode();
  return (
    <FluentProvider theme={sessionTheme(undefined, dark)}>
      <ToasterBridge />
    </FluentProvider>
  );
}
