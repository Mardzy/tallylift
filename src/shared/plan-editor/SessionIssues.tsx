import { MessageBar, MessageBarBody } from '@fluentui/react-components';
import { strings } from './strings';
import { useSessionEditorContext } from './sessionEditorContext';

/** Problems that are not about the name, such as an empty session. */
export function SessionIssues() {
  const issues = useSessionEditorContext(s => s.otherIssues);
  return (
    <>
      {issues.map(issue => (
        <MessageBar key={`${issue.code}:${JSON.stringify(issue.params)}`} intent="warning">
          <MessageBarBody>{strings.issue(issue)}</MessageBarBody>
        </MessageBar>
      ))}
    </>
  );
}
