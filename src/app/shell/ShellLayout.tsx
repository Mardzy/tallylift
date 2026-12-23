import { FluentProvider } from '@fluentui/react-components';
import { FloatingButton } from '../../features/chat';
import { appTheme } from '../../theme';
import { BackBar } from './BackBar';
import { DisclaimerUpdate } from './DisclaimerUpdate';
import { NavBar } from './NavBar';
import { NavRail } from './NavRail';
import { NavSidebar } from './NavSidebar';
import { ScreenOutlet } from './ScreenOutlet';
import { useShellContext } from './shellContext';
import { useShellGlobalStyles, useShellStyles } from './useShellStyles.styles';

/** The app's frame: the bottom bar, the rail or the sidebar for this width, and the open screen beside or above it. */
export function ShellLayout({ className }: { className?: string }) {
  const layout = useShellContext(s => s.layout);
  const leftHanded = useShellContext(s => s.leftHanded);
  const dark = useShellContext(s => s.dark);
  const coachButton = useShellContext(s => s.coachButton);
  useShellGlobalStyles();
  const classes = useShellStyles({ layout, mirrored: leftHanded, coachButton, className });
  return (
    <FluentProvider theme={appTheme(dark)} className={classes.root}>
      {layout === 'rail' && <NavRail />}
      {layout === 'sidebar' && <NavSidebar />}
      <div className={classes.content}>
        <BackBar />
        <ScreenOutlet />
      </div>
      {layout === 'bar' && <NavBar />}
      {coachButton && <FloatingButton bar={layout === 'bar'} mirrored={leftHanded} />}
      <DisclaimerUpdate />
    </FluentProvider>
  );
}
