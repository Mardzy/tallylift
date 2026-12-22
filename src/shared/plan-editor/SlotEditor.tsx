import { Body1, Caption1 } from '@fluentui/react-components';
import * as React from 'react';
import { fromKg, weightUnit } from '../../../lib/units';
import { Stepper } from '../../ui';
import { Glyph } from './Glyph';
import { SlotButtons } from './SlotButtons';
import { SlotReps } from './SlotReps';
import { strings } from './strings';
import { useSessionEditorContext } from './sessionEditorContext';
import { useSessionEditorStyles } from './useSessionEditorStyles.styles';

/** One exercise of the session: its name and buttons, the sets stepper and the reps. */
export function SlotEditor({ index }: { index: number }) {
  const slot = useSessionEditorContext(s => s.session.slots[index]);
  const mirrored = useSessionEditorContext(s => s.mirrored);
  const minSets = useSessionEditorContext(s => s.minSets);
  const maxSets = useSessionEditorContext(s => s.maxSets);
  const weightUnits = useSessionEditorContext(s => s.weightUnits);
  const setSets = useSessionEditorContext(s => s.setSets);
  const classes = useSessionEditorStyles({ mirrored });
  const changeSets = React.useCallback((n: number) => setSets(index, n), [setSets, index]);
  if (!slot) return null;
  const { exercise } = slot;
  return (
    <li className={classes.slotItem}>
      <div role="group" aria-label={exercise} className={classes.slotBody}>
        <div className={classes.slotHead}>
          <Body1 className={classes.slotTitle}>{exercise}</Body1>
          <SlotButtons index={index} />
        </div>
        <div className={classes.slotFields}>
          <Stepper
            label={strings.setsLabel}
            value={slot.sets}
            min={minSets}
            max={maxSets}
            onChange={changeSets}
            decreaseLabel={strings.setsLess({ exercise })}
            increaseLabel={strings.setsMore({ exercise })}
            decreaseIcon={<Glyph kind="minus" />}
            increaseIcon={<Glyph kind="plus" />}
            mirrored={mirrored}
          />
          <SlotReps index={index} />
        </div>
        {weightUnits && (
          <Caption1 className={classes.slotNote}>
            {slot.kg > 0
              ? strings.startsAt({ amount: fromKg(slot.kg, weightUnits), unit: weightUnit(weightUnits) })
              : strings.bodyweight}
          </Caption1>
        )}
      </div>
    </li>
  );
}
