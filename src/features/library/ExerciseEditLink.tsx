import type * as React from 'react';
import { Button } from '../../ui';
import { followFromOverlay } from '../../ui/useBackToClose';
import { EditGlyph } from './EditGlyph';
import { useExerciseDetailContext } from './exerciseDetailContext';
import { strings } from './strings';
import { routeSegment } from '../../shared/route-segment/routeSegment';

/** The pencil that opens Edit exercise. Inside a peek it leaves the peek's history layer first. */
export function ExerciseEditLink() {
  const id = useExerciseDetailContext(s => s.id);
  const peeking = useExerciseDetailContext(s => s.peeking);
  const href = `#/exercises/${routeSegment(id)}/edit`;
  return (
    <Button
      as="a"
      href={href}
      appearance="subtle"
      aria-label={strings.detail.edit}
      icon={<EditGlyph />}
      {...(peeking && { onClick: (e: React.MouseEvent) => followFromOverlay(e, () => void (location.hash = href)) })}
    />
  );
}
