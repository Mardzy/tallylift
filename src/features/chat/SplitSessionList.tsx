import { Body1, Body1Strong, Caption1 } from '@fluentui/react-components';
import type { SplitSession } from './splitText';
import { useSplitCardStyles } from './useSplitCardStyles.styles';

/** One session of a split card: its name and an exercise per line. */
export function SplitSessionList({ session }: { session: SplitSession }) {
  const classes = useSplitCardStyles();
  return (
    <section className={classes.session}>
      <Body1Strong as="h3" className={classes.name}>
        {session.name}
      </Body1Strong>
      {session.description && <Caption1>{session.description}</Caption1>}
      <ul className={classes.exercises}>
        {session.exercises.map((line, j) => (
          <li key={`${line}-${j}`}>
            <Body1>{line}</Body1>
          </li>
        ))}
      </ul>
    </section>
  );
}
