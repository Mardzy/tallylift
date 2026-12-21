import * as React from 'react';

/** The one thing the gallery remembers: whether the list and detail demo shows its detail pane. */
export function useGalleryState() {
  const [showDetail, setShowDetail] = React.useState(false);
  return { showDetail, setShowDetail };
}
