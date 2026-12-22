/** How the AI coach is shown: a bottom sheet, a side panel over the content, or a panel beside it. */
export type SurfaceMode = 'sheet' | 'panel' | 'inline';

/** The surface for the widths that match: from 600 px a side panel, from 1440 px one beside the content. */
export function surfaceMode({ medium, wide }: { medium: boolean; wide: boolean }): SurfaceMode {
  if (wide) return 'inline';
  return medium ? 'panel' : 'sheet';
}
