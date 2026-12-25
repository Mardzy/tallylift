/**
 * A name as one address segment. Like encodeURIComponent, but a name that equals a fixed route segment ("new", "~edit",
 * "~popular") gets its first character percent-encoded, so it still matches `:param` and decodes to the same name
 * instead of opening the add or edit screen.
 */
export function routeSegment(name: string): string {
  const encoded = encodeURIComponent(name);
  if (encoded === 'new' || encoded.startsWith('~')) {
    return `%${encoded.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}${encoded.slice(1)}`;
  }
  return encoded;
}
