import { MessageBar, MessageBarBody } from '@fluentui/react-components';
import { strings } from './strings';
import { useRotationEditorContext } from './rotationEditorContext';

/** What is wrong with the rotation, as text. */
export function RotationIssues() {
  const issues = useRotationEditorContext(s => s.issues);
  return (
    <>
      {issues.map(issue => (
        <MessageBar key={issue.code} intent="warning">
          <MessageBarBody>{strings.issue(issue)}</MessageBarBody>
        </MessageBar>
      ))}
    </>
  );
}
