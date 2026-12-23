import { Body1, Field, Input, mergeClasses, type InputOnChangeData } from '@fluentui/react-components';
import * as React from 'react';
import { ActionRow, Button } from '../../ui';
import { ExternalLink } from '../../shared/external-link';
import { links } from './links';
import { strings } from './strings';
import { useKeyScreenState } from './useKeyScreenState';
import { coachScreenClassNames, useCoachScreenRootStyles, useCoachScreenStyles } from './useCoachScreenStyles.styles';

/** The key form, at #/more/coach/key: paste, Check and save. A key that fails the check is not saved. */
export function KeyScreen({ className }: { className?: string }) {
  const state = useKeyScreenState();
  const root = useCoachScreenRootStyles();
  const classes = useCoachScreenStyles();
  const onInput = React.useCallback(
    (_e: React.ChangeEvent<HTMLInputElement>, data: InputOnChangeData) => state.change(data.value),
    [state],
  );
  const onSubmit = React.useCallback(
    (e: React.SyntheticEvent) => {
      e.preventDefault();
      state.submit();
    },
    [state],
  );
  return (
    <div className={mergeClasses(coachScreenClassNames.root, root, className)}>
      <form className={mergeClasses(coachScreenClassNames.form, classes.form)} onSubmit={onSubmit}>
        <Field
          label={strings.keyLabel}
          hint={strings.keyHint}
          validationState={state.error ? 'error' : 'none'}
          validationMessage={state.error}
        >
          <Input
            type="password"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            value={state.value}
            onChange={onInput}
          />
        </Field>
        <ActionRow
          mirrored={state.mirrored}
          secondary={
            <Button as="a" href="#/more/coach">
              {strings.cancel}
            </Button>
          }
          primary={
            <Button type="submit" appearance="primary" disabled={!state.canSubmit}>
              {state.status === 'checking' ? strings.checking : strings.checkAndSave}
            </Button>
          }
        />
      </form>
      <Body1 className={classes.secondary}>
        {strings.noKeyYet} <ExternalLink href={links.keys}>{strings.howToGet}</ExternalLink>
        {strings.sentenceEnd}
      </Body1>
    </div>
  );
}
