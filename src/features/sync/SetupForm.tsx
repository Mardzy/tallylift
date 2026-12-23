import { Body1, MessageBar, MessageBarBody } from '@fluentui/react-components';
import { ExternalLink } from '../../shared/external-link';
import { TextField } from '../../shared/forms';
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
      <TextField
        control={state.control}
        name="repo"
        label={text.repository}
        placeholder={text.repositoryPlaceholder}
        literal
      />
      <TextField control={state.control} name="branch" label={text.branch} literal />
      <TextField
        control={state.control}
        name="token"
        label={text.token}
        type="password"
        autoComplete="off"
        hint={
          <>
            {text.tokenHintBefore}
            <ExternalLink href={TOKEN_URL}>{text.tokenLink}</ExternalLink>
            {text.tokenHintAfter}
          </>
        }
      />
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
