import { Body1 } from '@fluentui/react-components';
import { ExternalLinkButton } from '../../shared/external-link';
import { Button } from '../../ui';
import { strings } from './strings';
import { ISSUES_URL, useCrashScreenState } from './useCrashScreenState';
import { useCrashScreenStyles } from './useCrashScreenStyles.styles';

export interface CrashScreenProps {
  /** What was thrown while a screen rendered. */
  error: Error;
  className?: string;
}

/** What the app shows instead of a blank page when a screen crashes: what happened, Reload, Copy diagnostics, Report a problem. */
export function CrashScreen({ error, className }: CrashScreenProps) {
  const { diagnostics, copyStatus, copy, reload, headingRef } = useCrashScreenState(error);
  const classes = useCrashScreenStyles({ className });
  return (
    <main className={classes.root}>
      <h1 ref={headingRef} tabIndex={-1} className={classes.heading}>
        {strings.title}
      </h1>
      <Body1>{strings.text}</Body1>
      <Body1>{strings.check}</Body1>
      <div className={classes.actions}>
        <Button appearance="primary" onClick={reload}>
          {strings.reload}
        </Button>
        <Button onClick={copy}>{strings.copy}</Button>
        <ExternalLinkButton href={ISSUES_URL} appearance="secondary">
          {strings.report}
        </ExternalLinkButton>
      </div>
      <Body1 role="status">
        {copyStatus === 'copied' && strings.copied}
        {copyStatus === 'failed' && strings.copyFailed}
      </Body1>
      <pre className={classes.details} role="region" tabIndex={0} aria-label={strings.diagnosticsLabel}>
        {diagnostics}
      </pre>
    </main>
  );
}
