import type { ProgramRule } from '../../../lib/program-rules';
import { ListGroup, ListRow, SectionHeader } from '../../ui';
import { strings } from './strings';

/** The split's own rules under the list; nothing for a split that has none. */
export function RuleCards({ rules }: { rules: ProgramRule[] }) {
  if (!rules.length) return null;
  return (
    <ListGroup header={<SectionHeader>{strings.rules}</SectionHeader>}>
      {rules.map(({ title, text }, i) => (
        <ListRow key={i} title={title} {...(text && { secondary: text })} />
      ))}
    </ListGroup>
  );
}
