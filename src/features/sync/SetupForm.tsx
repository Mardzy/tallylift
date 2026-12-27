import { Body1, MessageBar, MessageBarBody, MessageBarTitle } from '@fluentui/react-components';
import { ExternalLink } from '../../shared/external-link';
import { TextField } from '../../shared/forms';
import { ActionRow, Button } from '../../ui';
import { strings } from './strings';
import type { GitHubSetupState } from './useGitHubSetupState';
import { useGitHubSetupStyles } from './useGitHubSetupStyles.styles';

const TOKEN_URL = 'https://github.com/settings/personal-access-tokens/new';
const GUIDE_URL = 'https://github.com/Mardzy/tallylift/blob/main/docs/sync-setup.md#2-create-a-fine-grained-token';

/** Repository, branch and token, an error in words, and Connect. `inApp` adds the note that the data shown changes. */
export function SetupForm({ state, inApp = false }: { state: GitHubSetupState; inApp?: boolean }) {
  const classes = useGitHubSetupStyles({});
  const text = strings.setup;
  return (
    <form className={classes.root} noValidate onSubmit={state.submit}>
      <Body1>{text.lead}</Body1>
      {inApp && <Body1>{text.inAppNote}</Body1>}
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
            <ExternalLink href={GUIDE_URL}>{text.guideLink}</ExternalLink>
            {text.guideAfter}
          </>
        }
      />
      {state.publicRepo && (
        <MessageBar intent="warning" role="alert">
          <MessageBarBody>
            <MessageBarTitle>{text.publicRepo.title}</MessageBarTitle> {text.publicRepo.text}
          </MessageBarBody>
        </MessageBar>
      )}
      {state.error && (
        <MessageBar intent="error" role="alert" className={classes.error}>
          <MessageBarBody>{state.error}</MessageBarBody>
        </MessageBar>
      )}
      <ActionRow
        mirrored={state.mirrored}
        {...(state.back && {
          secondary: (
            <Button appearance="transparent" onClick={state.back}>
              {text.back}
            </Button>
          ),
        })}
        primary={
          <Button type="submit" appearance="primary" disabled={state.busy}>
            {state.busy ? text.connecting : state.publicRepo ? text.connectAnyway : text.connect}
          </Button>
        }
      />
    </form>
  );
}
