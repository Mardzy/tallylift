import { Body1 } from '@fluentui/react-components';
import { Glyph } from '../../../shared/plan-editor';
import { Stepper } from '../../../ui';
import { useBuilderContext } from './BuilderContext';
import { SessionNameField } from './SessionNameField';
import { builderStrings as strings } from './strings';
import { useBuilderStyles } from './useBuilderStyles.styles';

const less = <Glyph kind="minus" />;
const more = <Glyph kind="plus" />;

/** The second step of your own split: how many sessions, and a name for each. */
export function SessionsStep() {
  const names = useBuilderContext(s => s.draft.customNames);
  const mirrored = useBuilderContext(s => s.mirrored);
  const setCount = useBuilderContext(s => s.setSessionCount);
  const classes = useBuilderStyles();
  return (
    <>
      <Body1>{strings.sessionsIntro}</Body1>
      <Stepper
        label={strings.sessionsLabel}
        value={names.length}
        min={1}
        onChange={setCount}
        decreaseLabel={strings.fewerSessions}
        increaseLabel={strings.moreSessions}
        decreaseIcon={less}
        increaseIcon={more}
        mirrored={mirrored}
      />
      <div className={classes.names}>
        {names.map((name, i) => (
          <SessionNameField key={i} index={i} name={name} />
        ))}
      </div>
      <Body1>{strings.sessionsOutro}</Body1>
    </>
  );
}
