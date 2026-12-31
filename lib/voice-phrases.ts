// The fixed phrases of a voice workout (#1029): what the phone heard, as a command. Only a whole phrase that means one
// thing is understood; anything else is `unknown` and writes nothing. No AI coach is involved. Pure.
import { weightUnit, type Units } from './units.ts';

export type VoiceCommand =
  /** `load` is in the person's units, as typed on Train ("62.5", "BW+10"); absent means the weight that is due. */
  | { kind: 'set'; load?: string; reps: number }
  /**
   * `why`, when a number was heard: the unit is not the person's own, the reps were 0, or the numbers could mean more
   * than one thing.
   */
  | { kind: 'unknown'; why?: 'unit' | 'zero' | 'numbers' }
  | { kind: 'next' | 'last' | 'undo' | 'yes' | 'no' };

const FIXED: Record<string, 'next' | 'last' | 'undo' | 'yes' | 'no'> = {
  next: 'next',
  'what is next': 'next',
  "what's next": 'next',
  'whats next': 'next',
  repeat: 'next',
  'say that again': 'next',
  'last time': 'last',
  'what did i do last time': 'last',
  undo: 'undo',
  'undo that': 'undo',
  'scratch that': 'undo',
  yes: 'yes',
  no: 'no',
  cancel: 'no',
};

// Recognisers write small numbers as words. "to", "too" and "for" are left out on purpose: they could be anything.
const WORDS = 'one two three four five six seven eight nine ten eleven twelve'.split(' ');
const NUMBER = String.raw`\d+(?:\.\d+)?`;
const UNIT = String.raw`(?: ?(kg|kilos?|kilograms?|lbs?|pounds?))?`;
const BODYWEIGHT = String.raw`(?:body ?weight|bw)(?: ?(plus|minus|\+|-) ?(${NUMBER}))?`;
const REPS = String.raw`(\d+|${WORDS.join('|')})`;
const JOIN = String.raw`(for|by|times|x)`;
/** "3 times 10" may mean three sets of ten: under this weight only "for" and "by" are a weight. */
const SETS_BELOW = 11;

const WEIGHTED = new RegExp(`^(${NUMBER})${UNIT} ?${JOIN} ?${REPS}(?: reps?)?$`);
const BODY = new RegExp(`^${BODYWEIGHT}${UNIT} ?${JOIN} ?${REPS}(?: reps?)?$`);
const REPS_ONLY = new RegExp(`^${REPS} reps?$`);

/** Lower case, one space between words, decimals as "62.5", no full stop at the end. */
const clean = (heard: string): string =>
  heard
    .toLowerCase()
    .replace(/[’]/g, "'")
    .replace(/×/g, 'x')
    .replace(/(\d) ?point ?(\d)/g, '$1.$2')
    .replace(/(\d),(\d{1,2})(?!\d)/g, '$1.$2') // "1,000" is left alone: a thousand or one kilo, so not understood
    .replace(/[.!?]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();

const count = (text: string): number => (WORDS.includes(text) ? WORDS.indexOf(text) + 1 : Number(text));

/** A unit that was said must be the person's own: "80 pounds" in a metric app is not 80 kg. */
const wrongUnit = (said: string | undefined, units: Units): boolean =>
  !!said && (said.startsWith('k') ? 'kg' : 'lb') !== weightUnit(units);

const set = (reps: string, load?: string): VoiceCommand => {
  const n = count(reps);
  if (n < 1) return { kind: 'unknown', why: 'zero' };
  return load === undefined ? { kind: 'set', reps: n } : { kind: 'set', load, reps: n };
};

function understand(text: string, units: Units): VoiceCommand {
  const fixed = Object.hasOwn(FIXED, text) ? FIXED[text] : undefined;
  if (fixed) return { kind: fixed };
  const weighted = WEIGHTED.exec(text);
  if (weighted) {
    const [, load, unit, join, reps] = weighted;
    const maybeSets = !unit && (join === 'times' || join === 'x') && Number(load) < SETS_BELOW;
    if (wrongUnit(unit, units)) return { kind: 'unknown', why: 'unit' };
    return maybeSets ? { kind: 'unknown' } : set(reps!, load);
  }
  const body = BODY.exec(text);
  if (body) {
    const [, sign, extra, unit, , reps] = body;
    if (wrongUnit(unit, units)) return { kind: 'unknown', why: 'unit' };
    return set(reps!, extra ? `BW${sign === 'minus' || sign === '-' ? '-' : '+'}${extra}` : 'BW');
  }
  const only = REPS_ONLY.exec(text);
  return only ? set(only[1]!) : { kind: 'unknown' };
}

export function parseVoiceCommand(heard: string, units: Units): VoiceCommand {
  const text = clean(heard);
  const command = understand(text, units);
  return command.kind === 'unknown' && !command.why && /\d/.test(text) ? { kind: 'unknown', why: 'numbers' } : command;
}
