import { Body1 } from '@fluentui/react-components';
import { ListDetail } from '../../ui';
import { SessionContainer } from './session/SessionContainer';
import { SplitsContainer } from './SplitsContainer';
import { pairStrings } from './strings';
import type { SplitsOptions } from './useSplitsState';
import { useSplitsPageState } from './useSplitsPageState';
import { useSplitsPageStyles } from './useSplitsPageStyles.styles';

export interface SplitsPageProps extends SplitsOptions {
  /** The picked session's name (#/splits/:session), or null for the list alone. */
  session: string | null;
}

/**
 * Splits at #/splits and a session at #/splits/:session. Under 1024 px they take the screen one at a time, with Back
 * from the session; from 1024 px the sessions and the picked session sit side by side and the session has no Back.
 */
export function SplitsPage({ store, onChanged, back, session }: SplitsPageProps) {
  const { wide, mirrored } = useSplitsPageState();
  const classes = useSplitsPageStyles({});
  if (!wide) {
    return session === null ? (
      <SplitsContainer store={store} onChanged={onChanged} back={back} />
    ) : (
      <SessionContainer store={store} name={session} onChanged={onChanged} />
    );
  }
  const picked =
    session === null ? (
      <Body1 className={classes.hint}>{pairStrings.pickSession}</Body1>
    ) : (
      <SessionContainer key={session} store={store} name={session} onChanged={onChanged} embedded />
    );
  return (
    <main>
      <ListDetail
        list={<SplitsContainer store={store} onChanged={onChanged} back={back} embedded />}
        detail={picked}
        showDetail={session !== null}
        mirrored={mirrored}
      />
    </main>
  );
}
