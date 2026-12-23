import { Body1, Field, Input, MessageBar, MessageBarBody } from '@fluentui/react-components';
import { ExternalLink } from '../../shared/external-link';
import { ActionRow, Button } from '../../ui';
import { strings } from './strings';
import type { GitHubSetupState } from './useGitHubSetupState';
import { useGitHubSetupStyles } from './useGitHubSetupStyles.styles';

const TOKEN_URL = 'https://github.com/settings/personal-access-tokens/new';

/** Repository, branch and token, an error in words, and Connect. */
export function SetupForm({ state }: { state: GitHubSetupState }) {
  const classes = useGitHubSetupStyles({});
  const text = strings.setup;
  return (
    <form className={classes.root} noValidate onSubmit={state.submit}>
      <Body1>{text.lead}</Body1>
      <Field label={text.repository}>
        <Input
          placeholder={text.repositoryPlaceholder}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          value={state.repo}
          onChange={state.changeRepo}
        />
      </Field>
      <Field label={text.branch}>
        <Input
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          value={state.branch}
          onChange={state.changeBranch}
        />
      </Field>
      <Field
        label={text.token}
        hint={
          <>
            {text.tokenHintBefore}
            <ExternalLink href={TOKEN_URL}>{text.tokenLink}</ExternalLink>
            {text.tokenHintAfter}
          </>
        }
      >
        <Input type="password" autoComplete="off" value={state.token} onChange={state.changeToken} />
      </Field>
      {state.error && (
        <MessageBar intent="error" role="alert">
          <MessageBarBody>{state.error}</MessageBarBody>
        </MessageBar>
      )}
      <ActionRow
        mirrored={state.mirrored}
        secondary={
          <Button appearance="transparent" onClick={state.back}>
            {text.back}
          </Button>
        }
        primary={
          <Button type="submit" appearance="primary" disabled={state.busy}>
            {state.busy ? text.connecting : text.connect}
          </Button>
        }
      />
    </form>
  );
}
