import { SectionHeader } from '../../ui';
import type * as React from 'react';
import { useGalleryStyles } from './useGalleryStyles.styles';

/** One heading and the components under it. */
export function GallerySection({ title, children }: { title: string; children: React.ReactNode }) {
  const classes = useGalleryStyles();
  return (
    <section className={classes.section}>
      <SectionHeader>{title}</SectionHeader>
      {children}
    </section>
  );
}
