/** Drop the indent the lines after the title share, so a text indented under its title reads flush left. */
export function dedent(text: string): string {
  const lines = text.split('\n');
  const indent = (line: string) => line.length - line.trimStart().length;
  const shared = lines
    .slice(1)
    .filter(line => line.trim() !== '')
    .map(indent);
  const common = shared.length === 0 ? 0 : Math.min(...shared);
  return lines.map((line, i) => (i === 0 ? line : line.slice(Math.min(common, indent(line))).trimEnd())).join('\n');
}

/** Join a paragraph's hard-wrapped lines into one, so the text wraps to the screen. Indented lines (lists) stay apart. */
export function reflow(text: string): string {
  return text
    .split('\n\n')
    .map(paragraph => {
      const lines = paragraph.split('\n');
      return lines.some(line => line.startsWith(' ')) ? paragraph : lines.join(' ');
    })
    .join('\n\n');
}

/** A licence text as shown on screen: whitespace only is changed (indent and line breaks), never the words. */
export function readableText(text: string): string {
  return reflow(dedent(text));
}
