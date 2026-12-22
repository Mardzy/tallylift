import { ListGroup, ListRow, SectionHeader } from '../../ui';
import { strings } from './strings';

/** The programme's rules under the list. Set 3's rule shows only when the session has a set 3. */
export function RuleCards({ setCount }: { setCount: number }) {
  const rules = [
    [strings.ruleSet1, strings.ruleSet1Text],
    [strings.ruleSet2, strings.ruleSet2Text],
    ...(setCount > 2 ? [[strings.ruleSet3, strings.ruleSet3Text]] : []),
    [strings.ruleProgress, strings.ruleProgressText],
  ] as const;
  return (
    <ListGroup header={<SectionHeader>{strings.rules}</SectionHeader>}>
      {rules.map(([title, text]) => (
        <ListRow key={title} title={title} secondary={text} />
      ))}
    </ListGroup>
  );
}
