import { Body1, MessageBar, MessageBarBody, Subtitle2 } from '@fluentui/react-components';
import { useBuilderContext } from './BuilderContext';
import { builderStrings as strings } from './strings';
import { useBuilderStyles } from './useBuilderStyles.styles';

/** The last step: the sets each muscle group gets round the rotation, what is missing, and a failed save. */
export function CheckStep() {
  const summary = useBuilderContext(s => s.finish.summary);
  const replacing = useBuilderContext(s => s.finish.replacing);
  const error = useBuilderContext(s => s.finish.error);
  const classes = useBuilderStyles();
  if (!summary) return null;
  return (
    <>
      <section aria-label={strings.setsRegion} className={classes.group}>
        <Subtitle2 as="h3">{strings.setsHeading}</Subtitle2>
        <ul className={classes.list}>
          {summary.sets.map(({ group, sets }) => (
            <li key={group}>
              <Body1>{strings.setsOf({ group, sets })}</Body1>
            </li>
          ))}
        </ul>
      </section>
      <section aria-label={strings.notesRegion} className={classes.group}>
        {summary.missing.length ? (
          <ul className={classes.list}>
            {summary.missing.map(group => (
              <li key={group}>
                <Body1>{strings.noDirectWork({ group })}</Body1>
              </li>
            ))}
          </ul>
        ) : (
          <Body1>{strings.allCovered}</Body1>
        )}
        <Body1>{strings.changeLater}</Body1>
        {replacing && <Body1>{strings.keptInSaved}</Body1>}
      </section>
      {error && (
        <MessageBar intent="error">
          <MessageBarBody>{error}</MessageBarBody>
        </MessageBar>
      )}
    </>
  );
}
