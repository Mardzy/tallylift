import { Body1, MessageBar, MessageBarBody } from '@fluentui/react-components';
import { Button, EmptyState, SkeletonRows, TitleBar } from '../../../ui';
import { AddGlyph } from '../AddGlyph';
import { sessionStrings as strings } from '../strings';
import { SessionActions } from './SessionActions';
import { SessionDialog } from './SessionDialog';
import { useSessionContext } from './SessionContext';
import { SlotRows } from './SlotRows';
import { useSessionStyles } from './useSessionStyles.styles';
import { routeSegment } from '../../../shared/route-segment/routeSegment';

const PARENT = '#/splits';

/** A session, at #/splits/:session: its description, its exercises in order, and Edit, Duplicate and Delete. */
export function SessionScreen({ embedded = false }: { embedded?: boolean }) {
  const status = useSessionContext(s => s.status);
  const loadError = useSessionContext(s => s.loadError);
  const failure = useSessionContext(s => s.failure);
  const session = useSessionContext(s => s.session);
  const mirrored = useSessionContext(s => s.mirrored);
  const classes = useSessionStyles({ mirrored });
  const add = session && (
    <Button
      as="a"
      href={`#/splits/${routeSegment(session.name)}/slot/new-${Math.max(0, session.sections.length - 1)}`}
      appearance="subtle"
      aria-label={strings.addExercise}
      icon={<AddGlyph />}
    />
  );
  const Root = embedded ? 'div' : 'main';
  const backProps = embedded ? {} : { backHref: PARENT, backLabel: strings.back };
  return (
    <Root>
      <TitleBar
        title={session?.name ?? strings.notFound}
        level={embedded ? 'h2' : 'h1'}
        band={!embedded}
        mirrored={mirrored}
        {...backProps}
        {...(add && { actions: [add] as [React.ReactNode] })}
      />
      {status === 'loading' && <SkeletonRows count={3} label={strings.loading} className={classes.root} />}
      {status === 'failed' && (
        <div className={classes.root}>
          <MessageBar intent="error" role="alert">
            <MessageBarBody>{loadError}</MessageBarBody>
          </MessageBar>
        </div>
      )}
      {status === 'missing' && (
        <EmptyState
          title={strings.notFound}
          text={strings.notFoundText}
          action={
            <Button as="a" href={PARENT}>
              {strings.toSplits}
            </Button>
          }
        />
      )}
      {status === 'ready' && session && (
        <div className={classes.root}>
          {session.description && (
            <section aria-label={strings.description}>
              <Body1 className={classes.note}>{session.description}</Body1>
            </section>
          )}
          {failure && (
            <MessageBar intent="error" role="alert">
              <MessageBarBody>{failure}</MessageBarBody>
            </MessageBar>
          )}
          <SlotRows />
          <SessionActions />
        </div>
      )}
      <SessionDialog />
    </Root>
  );
}
