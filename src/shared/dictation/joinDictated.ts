/** What the text box holds while dictating: what was typed before, then the words heard so far, one space between. */
export function joinDictated(before: string, heard: string): string {
  if (heard === '') return before;
  if (before === '' || /\s$/.test(before)) return `${before}${heard}`;
  return `${before} ${heard}`;
}
