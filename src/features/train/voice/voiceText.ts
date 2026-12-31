// A voice workout's codes as the sentences it says (#1029). Pure.
import { showLoad, weightUnit, type Units } from '../../../../lib/units';
import type { VoiceResult } from '../../../../lib/voice-actions';
import type { VoiceDay } from '../../../../lib/voice-next';
import { strings } from './strings';

const spokenLoad = (load: string, units: Units) =>
  load ? strings.load({ load: showLoad(load, units), unit: weightUnit(units) }) : '';

/** "Bench press, set 2: 80 kilos for 8." or why there is none. */
export function promptText(day: VoiceDay, units: Units): string {
  if (day.state === 'no-workout') return strings.noWorkout;
  if (day.state === 'done') return strings.complete;
  const { row, index, load, reps } = day.next;
  return strings.next({ exercise: row.name, n: index + 1, load: spokenLoad(load, units), reps });
}

function lastText(sets: string[], units: Units): string {
  const said = sets.map(text => {
    const [load = '', reps = ''] = text.split(' × ');
    return strings.lastSet({ load: spokenLoad(load, units), reps });
  });
  return said.length ? strings.lastTime({ sets: said.join(', ') }) : strings.noLastTime;
}

export function resultText(result: VoiceResult, units: Units): string {
  switch (result.code) {
    case 'prompt':
      return promptText(result.day, units);
    case 'logged': {
      const logged = strings.logged({ load: spokenLoad(result.load, units), reps: result.reps });
      return `${logged} ${promptText(result.day, units)}`;
    }
    case 'undone':
      return `${strings.undone} ${promptText(result.day, units)}`;
    case 'last':
      return lastText(result.sets, units);
    case 'unusual':
      return strings.unusual({ load: spokenLoad(result.load, units), reps: result.reps });
    case 'dropped':
      return strings.dropped;
    case 'wrong-unit':
      return strings.wrongUnit({ unit: weightUnit(units) });
    case 'zero-reps':
      return strings.zeroReps;
    case 'unclear-numbers':
      return strings.unclearNumbers;
    case 'not-understood':
      return strings.notUnderstood;
    case 'nothing-to-undo':
      return strings.nothingToUndo;
    case 'need-load':
      return strings.needLoad;
    case 'failed':
      return strings.failed;
  }
}
