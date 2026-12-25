import { Body1 } from '@fluentui/react-components';
import * as React from 'react';
import { ActionRow, Button, ListGroup, ListRow, SectionHeader } from '../../ui';
import { rotationChain } from './splitsModel';
import { strings } from './strings';
import { useSplitsContext } from './SplitsContext';
import { useSplitsStyles } from './useSplitsStyles.styles';

/** The split Train follows: its name, its rotation, Edit, and Pause or Resume. */
export function CurrentSplit() {
  const program = useSplitsContext(s => s.program);
  const inactive = useSplitsContext(s => s.inactive);
  const mirrored = useSplitsContext(s => s.mirrored);
  const askPause = useSplitsContext(s => s.askPause);
  const askEnd = useSplitsContext(s => s.askEnd);
  const setStatus = useSplitsContext(s => s.setStatus);
  const resume = React.useCallback(() => void setStatus('active'), [setStatus]);
  const classes = useSplitsStyles({});
  const region = React.useRef<HTMLElement>(null);
  const changed = `${program?.status}|${program?.title}`;
  const seen = React.useRef(changed);
  // Pause, End, Resume and Use replace the pressed button: focus moves to the split, so it isn't lost on the page.
  React.useEffect(() => {
    if (seen.current !== changed) region.current?.focus();
    seen.current = changed;
  }, [changed]);
  if (!program) return null;
  const chain = rotationChain(program.rotation);
  const title = strings.splitTitle({
    title: program.title || strings.yourSplit,
    status: inactive ? program.status : null,
  });
  const header = <SectionHeader>{inactive ? strings.noActiveSplit : strings.activeSplit}</SectionHeader>;
  return (
    <section ref={region} tabIndex={-1} aria-label={strings.split} className={classes.group}>
      <ListGroup header={header}>
        <ListRow title={title} {...(program.description && { secondary: program.description })} mirrored={mirrored} />
        <ListRow title={strings.rotation} secondary={chain || strings.rotationNotSet} mirrored={mirrored} />
        <ListRow title={strings.editSplit} href="#/splits/~edit" mirrored={mirrored} />
      </ListGroup>
      {inactive && <Body1>{strings.inactiveNote}</Body1>}
      <ActionRow
        mirrored={mirrored}
        secondaryAfter
        primary={
          inactive ? (
            <Button appearance="primary" onClick={resume}>
              {strings.resume}
            </Button>
          ) : (
            <Button onClick={askPause}>{strings.pauseButton}</Button>
          )
        }
        {...(!inactive && { secondary: <Button onClick={askEnd}>{strings.endButton}</Button> })}
      />
    </section>
  );
}
