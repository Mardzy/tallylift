/** Bytes as megabytes with one decimal, for the download progress line. Digits only: the screen adds the unit. */
export function formatMegabytes(bytes: number): string {
  return (Math.max(0, bytes) / 1_000_000).toFixed(1);
}
