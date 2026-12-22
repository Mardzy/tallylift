import { Chip } from './Chip';
import { emptyChatStrings } from './strings';

const CHIPS = [emptyChatStrings.chipSets, emptyChatStrings.chipWeight, emptyChatStrings.chipHistory];

/** Three fixed suggestions. */
export function SuggestionChips({ className }: { className: string }) {
  return (
    <ul className={className} aria-label={emptyChatStrings.chipsLabel}>
      {CHIPS.map(text => (
        <Chip key={text} text={text} />
      ))}
    </ul>
  );
}
