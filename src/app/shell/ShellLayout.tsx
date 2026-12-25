import { FluentProvider } from '@fluentui/react-components';
import { FloatingButton } from '../../features/chat';
import { appTheme } from '../../theme';
import { CrashBoundary, CrashScreen } from '../crash';
import { BackBar } from './BackBar';
import { DisclaimerUpdate } from './DisclaimerUpdate';
import { ExercisePeekHost } from './ExercisePeekHost';
import { NavBar } from './NavBar';
import { NavRail } from './NavRail';
import { NavSidebar } from './NavSidebar';
import { ScreenOutlet } from './ScreenOutlet';
import { useShellContext } from './shellContext';
import { useShellGlobalStyles, useShellStyles } from './useShellStyles.styles';

const renderCrash = (error: Error) => <CrashScreen error={error} />;

/** The app's frame: the bottom bar, the rail or the sidebar for this width, and the open screen beside or above it. */
export function ShellLayout({ className }: { className?: string }) {
  const layout = useShellContext(s => s.layout);
  const leftHanded = useShellContext(s => s.leftHanded);
  const dark = useShellContext(s => s.dark);
  const coachButton = useShellContext(s => s.coachButton);
  const routePath = useShellContext(s => s.screen.entry.path);
  useShellGlobalStyles();
  const classes = useShellStyles({ layout, mirrored: leftHanded, coachButton, className });
  return (
    <FluentProvider theme={appTheme(dark)}>
      {/* Inside the provider: the peek's portal must sit under the theme. */}
      <ExercisePeekHost>
        {/* The layout class sits on this div, not the provider: Fluent copies the provider's class onto every popup's portal. */}
        <div className={classes.root}>
          {layout === 'rail' && <NavRail />}
          {layout === 'sidebar' && <NavSidebar />}
          <div className={classes.content}>
            <BackBar />
            <CrashBoundary resetKey={routePath} fallback={renderCrash}>
              <ScreenOutlet />
            </CrashBoundary>
          </div>
          {layout === 'bar' && <NavBar />}
          {coachButton && <FloatingButton bar={layout === 'bar'} mirrored={leftHanded} />}
          <DisclaimerUpdate />
        </div>
      </ExercisePeekHost>
    </FluentProvider>
  );
}
