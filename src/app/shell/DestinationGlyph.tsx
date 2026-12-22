import type { Tab } from '../../routes';
/** The 24 x 24 filled icon of each destination. */
const DESTINATION_GLYPHS: Record<Tab, string> = {
  today:
    'M20.57 14.86L22 13.43 20.57 12 17 15.57 8.43 7 12 3.43 10.57 2 9.14 3.43 7.71 2 5.57 4.14 4.14 2.71 2.71 4.14l1.43 1.43L2 7.71l1.43 1.43L2 10.57 3.43 12 7 8.43 15.57 17 12 20.57 13.43 22l1.43-1.43L16.29 22l2.14-2.14 1.43 1.43 1.43-1.43-1.43-1.43L22 16.29z',
  history: 'M5 9.2h3V19H5zM10.6 5h2.8v14h-2.8zM16 13h3v6h-3z',
  more: 'M4 6h16v2.4H4zM4 10.8h16v2.4H4zM4 15.6h16V18H4z',
};

/** The icon of Train, Results or More. Hidden from assistive technology: the link's label names it. */
export function DestinationGlyph({ tab }: { tab: Tab }) {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" focusable="false" fill="currentColor">
      <path d={DESTINATION_GLYPHS[tab]} />
    </svg>
  );
}
