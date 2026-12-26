import { MODEL_NAMES, type ModelId } from '../../shared/coach';
import type { DictationErrorCode } from '../../shared/dictation';

export const strings = {
  title: 'AI coach',
  newConversation: 'New conversation',
  close: 'Close',

  // Composer (#171)
  composerLabel: 'Message the AI coach',
  composerPlaceholder: 'Ask the AI coach…',
  addToMessage: 'Add to message',
  send: 'Send',
  stop: 'Stop',
  modelName: (model: ModelId) => MODEL_NAMES[model],
  composerHint: ({ model }: { model: string }) => `${model} · dictate with your keyboard's mic`,
  /** On Android the composer has its own mic (#133), so the hint no longer points to the keyboard's. */
  composerHintWithMic: ({ model }: { model: string }) => `${model} · tap the mic to dictate`,
  dictate: 'Dictate',
  stopDictating: 'Stop dictating',
  listening: 'Listening… tap the mic when you are done',
  /** Why dictation gave no text. Codes come from the speech plugin; a screen reader announces the line. */
  dictationError: {
    ERR_PERMISSION_DENIED: 'The microphone is off for TallyLift. Turn it on in Android settings to dictate.',
    ERR_NO_SPEECH: "Didn't catch that. Tap the mic and try again.",
    ERR_NETWORK:
      "Dictation needs a connection on this phone, or an offline language pack in the phone's speech settings. Type it, or try again online.",
    ERR_UNAVAILABLE: "This phone's speech recognition isn't available right now. Type it instead.",
    ERR_BUSY: 'Dictation is busy. Try again in a moment.',
    ERR_AUDIO: "The microphone isn't working. Type it instead.",
    ERR_UNKNOWN: 'Dictation stopped. Tap the mic and try again.',
  } satisfies Record<DictationErrorCode, string>,
};

// Transcript (#170)
export const transcriptStrings = {
  transcript: 'Conversation',
  working: 'Working…',
  /** What the working line says while this tool runs; any other tool says `working`. */
  workingTool: { create_split: 'Building your split…' } as Record<string, string>,
};

/** The empty chat (#172). */
export const emptyChatStrings = {
  heading: 'What did you do, or what do you need?',
  confirmRule:
    'Numbers you type are saved straight away, with Undo. Changes to your split and deletes wait for your OK.',
  chipsLabel: 'Try saying',
  chipSets: '50 for 10, then 50 for 7',
  chipWeight: 'Weighed 82.4 this morning',
  chipHistory: 'What did I lift last Push day?',
};

/** The floating button (#130). The text is short so it doesn't crowd the screen; the name is what a screen reader says. */
export const floatingButtonStrings = {
  text: 'AI',
  label: 'AI coach',
};

/** What the AI coach says when it can't answer (#131). Retry resends the last message. */
export const errorStrings = {
  tryAgain: 'Try again',
  fixKey: 'Fix the key',
  newConversation: 'New conversation',
  setUp: 'Set up the AI coach',
  noKey: 'There is no API key on this device yet.',
  badKey: "Anthropic didn't accept your API key.",
  noCredit: 'Your Anthropic account is out of credit. Top up in the Claude Console, then try again.',
  offline: "You're offline. Everything else in TallyLift still works and syncs later.",
  rateLimited: ({ seconds }: { seconds?: number | undefined }) =>
    seconds === undefined
      ? 'Too many messages in a short time. Try again in a moment.'
      : `Too many messages in a short time. Try again in ${seconds} ${seconds === 1 ? 'second' : 'seconds'}.`,
  overloaded: 'Claude is busy right now. Try again in a moment.',
  refused: "The AI coach can't help with that.",
  tooLong: 'This conversation is too long to continue.',
  unknown: 'Something went wrong talking to Claude, and nothing was half written.',
  stepLimit: "The AI coach stopped after too many steps. Say what's still to do and it will carry on.",
  notFound: "The AI coach couldn't find that, so that change was not written.",
  notFoundPick: 'Did you mean one of these?',
  stale: 'Your log changed on another device while the AI coach was working, so that change was not written.',
  partialWrite:
    'Part of that change was written and could not be taken back, because a file changed in between. Check your log before asking again.',
};

/** The chat without a key (#131): the empty chat's place, with no composer. */
export const noKeyStrings = {
  heading: 'Set up the AI coach',
  pitch:
    'Log and change things by typing. It uses your own Anthropic API key, billed to you, and your key stays on this device and is sent only to Anthropic, to use the AI coach.',
  setUp: 'Set up the AI coach',
  hide: 'Hide the AI button',
  hideNote: 'Without a key the button stays hidden. You can add a key any time in More → AI coach.',
};

/** The action line and the Undone line (#175). Parts of a line come from `actionText.ts`. */
export const actionStrings = {
  undo: 'Undo',
  undoNamed: ({ what }: { what: string }) => `Undo ${what}`,
  undone: 'Undone',
  alreadyUndone: 'Already undone',
  undoStale: 'Your log changed on another device, so nothing was undone.',
  undoFailed: 'Something went wrong, so nothing was undone.',
  today: 'today',
  /** A set as "80 kg × 8". */
  set: ({ load, reps }: { load: string; reps: string }) => `${load} × ${reps}`,
  loadWithUnit: ({ load, unit }: { load: string; unit: string }) => `${load} ${unit}`,
  logged: ({ exercise, sets, first }: { exercise: string; sets: string; first: number }) =>
    `Logged ${exercise} ${sets}, set ${first}`,
  loggedMany: ({ exercise, sets, first, last }: { exercise: string; sets: string; first: number; last: number }) =>
    `Logged ${exercise} ${sets}, sets ${first}–${last}`,
  changedSet: ({ exercise, set, before, after }: { exercise: string; set: number; before: string; after: string }) =>
    `Changed ${exercise} set ${set}: ${before} → ${after}`,
  deletedSet: ({ exercise, set, was }: { exercise: string; set: number; was: string }) =>
    `Deleted ${exercise} set ${set}: ${was}`,
  startedSession: ({ session }: { session: string }) => `Started ${session}`,
  addedBodyweight: ({ weight, date }: { weight: string; date: string }) => `Added bodyweight ${weight}, ${date}`,
  changedBodyweight: ({ weight, date }: { weight: string; date: string }) => `Changed bodyweight to ${weight}, ${date}`,
  addedMeasurements: ({ list, date }: { list: string; date: string }) => `Added ${list}, ${date}`,
  changedMeasurements: ({ list, date }: { list: string; date: string }) => `Changed ${list}, ${date}`,
  deletedEntry: ({ what, date }: { what: string; date: string }) => `Deleted ${what}, ${date}`,
  bodyweightEntry: 'bodyweight',
  measurementEntry: 'measurements',
  changedProfile: 'Changed your profile',
  addedSession: ({ session }: { session: string }) => `Added ${session} to the split`,
  changedSession: ({ session }: { session: string }) => `Changed ${session}`,
  changedRotation: 'Changed the rotation',
  fallback: 'Changed your data',
  /** What an Undo button names for each change. */
  undoSet: ({ exercise, set }: { exercise: string; set: string }) => `${exercise} ${set}`,
  undoSession: ({ session }: { session: string }) => session,
  undoBodyweight: ({ weight }: { weight: string }) => `bodyweight ${weight}`,
  undoMeasurements: ({ list }: { list: string }) => list,
  undoProfile: 'profile change',
  undoRotation: 'rotation',
  undoFallback: 'last change',
  /** One line for a batch applied together (#180), with one Undo. */
  changedMany: ({ count }: { count: number }) => `${count} changes applied`,
  undoMany: ({ count }: { count: number }) => `${count} changes`,
};

/** The confirm card and the Cancelled line (#176). Its variants (#177–#180) add to this block. */
export const confirmStrings = {
  pill: 'Needs your OK',
  apply: 'Apply',
  applyLog: 'Log it',
  applyAdd: 'Add it',
  applyAll: 'Apply all',
  cancel: 'Cancel',
  /** The Cancelled line: the card's title, then what happened. */
  cancelled: ({ title }: { title: string }) => `${title} · Cancelled, nothing changed`,
  /** After an Apply that didn't go through; the notice below says why. */
  notApplied: ({ title }: { title: string }) => `${title} · Not applied, nothing changed`,
  untypedNumbers: "You didn't type these numbers, so they wait for your OK.",
  swappedNumbers: "These numbers don't match what you typed, so they wait for your OK.",
  // What a card asks, for each write it can hold.
  logSets: ({ exercise, sets }: { exercise: string; sets: string }) =>
    exercise ? `Log ${exercise} ${sets}?` : `Log ${sets}?`,
  changeSet: ({ exercise, set, to }: { exercise: string; set: number; to: string }) =>
    exercise ? `Change ${exercise} set ${set} to ${to}?` : `Change set ${set} to ${to}?`,
  removedLine: ({ set }: { set: string }) => `− ${set}`,
  addBodyweight: ({ weight }: { weight: string }) => `Add bodyweight ${weight}?`,
  startSession: 'Start the due session?',
  generic: 'Apply this change?',
  many: ({ count }: { count: number }) => `Apply ${count} changes?`,
  /** The Cancelled line's tail after an Apply that wrote part of its changes (#180). */
  partlyApplied: ({ title }: { title: string }) => `${title} · Partly applied, check your log`,
  setLine: ({ set }: { set: string }) => `+ ${set}`,
  callLine: ({ text }: { text: string }) => `+ ${text}`,
  loadUnit: ({ load, unit }: { load: number; unit: string }) => `${load} ${unit}`,
  bodyweightLoad: ({ load, unit }: { load: number; unit: string }) =>
    `BW${load > 0 ? '+' : '−'}${Math.abs(load)} ${unit}`,
  bodyweight: 'BW',
  repsOnly: ({ reps }: { reps: number }) => `${reps} reps`,
  times: ({ load, reps }: { load: string; reps: number }) => `${load} × ${reps}`,
};

/** The split card and its Open link (#178). */
export const splitCardStrings = {
  /** What the card asks. */
  title: ({ name }: { name: string }) => (name ? `Start the split “${name}”?` : 'Start this split?'),
  apply: 'Start this split',
  /** The scrolling list of sessions, named for a screen reader. */
  sessionsLabel: 'Sessions',
  sessionCount: ({ count }: { count: number }) => (count === 1 ? '1 session' : `${count} sessions`),
  /** One exercise: "Bench Press 3 × 8–12 at 60 kg". */
  exercise: ({ name, sets, reps, load }: { name: string; sets: number; reps: string; load: string }) =>
    load ? `${name} ${sets} × ${reps} at ${load}` : `${name} ${sets} × ${reps}`,
  rotation: ({ order }: { order: string }) => `Rotation: ${order}`,
  /** What Apply also does besides starting the split. */
  alsoDoes: ({ first }: { first: string }) =>
    first
      ? `Today becomes ${first} unless you have logged a set today. Any current split goes to Saved splits.`
      : 'Any current split goes to Saved splits.',
  rotationJoin: ' → ',
  bodyweight: 'bodyweight',
  /** The action line after Apply. */
  started: ({ split }: { split: string }) => `Started the split ${split}`,
  undoStarted: ({ split }: { split: string }) => `the split ${split}`,
  open: 'Open',
  openNamed: 'Open in plan editor',
};

/** The delete card (#177): the confirm card in the danger style, for every write that removes something. */
export const deleteStrings = {
  pill: 'Delete · needs your OK',
  changed: 'This changed since the card was shown. Check it, then Delete again.',
  delete: 'Delete',
  setTitle: ({ set }: { set: number }) => `Delete set ${set}?`,
  /** "Underhand Lat Pulldown: 50 kg × 7, today." */
  setBody: ({ exercise, set, date }: { exercise: string; set: string; date: string }) =>
    `${exercise}: ${set}, ${date}.`,
  setBodyUnknown: ({ exercise, date }: { exercise: string; date: string }) => `${exercise}, ${date}.`,
  splitTitle: ({ split }: { split: string }) => `Delete the ${split} split?`,
  splitBody: "A saved split, not the one you're on. Past logs keep its sessions.",
  splitSessions: ({ sessions }: { sessions: string }) => `Sessions: ${sessions}.`,
  exerciseTitle: ({ exercise }: { exercise: string }) => `Delete ${exercise}?`,
  exerciseBody: 'An exercise you made, which no day plans or logs.',
  weightTitleToday: "Delete today's bodyweight?",
  weightTitle: ({ date }: { date: string }) => `Delete the bodyweight on ${date}?`,
  measurementsTitleToday: ({ what }: { what: string }) => `Delete today's ${what}?`,
  measurementsTitle: ({ what, date }: { what: string; date: string }) => `Delete the ${what} on ${date}?`,
  measurements: 'measurements',
  /** "86 cm, today." */
  entryBody: ({ values, date }: { values: string; date: string }) => `${values}, ${date}.`,
  valueUnit: ({ value, unit }: { value: number; unit: string }) => `${value} ${unit}`,
  namedValue: ({ name, value }: { name: string; value: string }) => `${name} ${value}`,
  today: 'today',
  generic: 'Delete this?',
  many: ({ count }: { count: number }) => `Make ${count} changes, with deletes?`,
};

/** A link button in an answer (#173): the label is the model's, the name adds where it goes. */
export const answerLinkStrings = {
  named: ({ label }: { label: string }) => `${label}, opens a screen`,
};

/** The session diff card and the rotation card (#179): the confirm card with − and + lines for a change to the split. */
export const editStrings = {
  changed: 'This changed since the card was shown. Check it, then Apply again.',
  generic: 'Change the split?',
  sessionTitle: ({ session }: { session: string }) => `Change ${session}?`,
  newSessionTitle: ({ session }: { session: string }) => `Add ${session} to the split?`,
  rotationTitle: 'Change the rotation?',
  /** The unchanged part of a line, from the file: "Cable Curl · 2 x 8-10 · RPE 9 · Flat bar". */
  slot: ({
    section,
    exercise,
    sets,
    rpe,
    notes,
  }: {
    section: string;
    exercise: string;
    sets: string;
    rpe: string;
    notes: string;
  }) =>
    [section ? `${section}: ${exercise}` : exercise, sets, rpe ? `RPE ${rpe}` : '', notes].filter(Boolean).join(' · '),
  name: ({ name }: { name: string }) => `Name: ${name}`,
  description: ({ text }: { text: string }) => (text ? `Description: ${text}` : 'No description'),
  rotation: ({ sessions }: { sessions: string }) => sessions,
  emptyRotation: 'No order: the sessions come round as listed',
  arrow: ' → ',
  nothingChanges: 'Nothing in the file would change.',
  reordered: 'The exercises that stay come in a new order.',
  rewritesSets: "Sets the AI coach can't write, like 5+ or AMRAP, become the sets and reps shown.",
  unknownExercises: ({ names }: { names: string }) => `${names} isn't in your exercises, so Apply would fail.`,
  nameTaken: ({ name }: { name: string }) => `A session called ${name} already exists, so Apply would fail.`,
  ambiguousExercises: ({ names }: { names: string }) =>
    `${names} matches more than one exercise, so Apply would fail. Say which one you mean.`,
  missingSession: ({ session }: { session: string }) =>
    `${session} isn't a session of this split, so Apply would fail.`,
  unknownSessions: ({ names }: { names: string }) => `${names} isn't a session of this split, so Apply would fail.`,
  staleRotation: ({ from }: { from: string }) => `The rotation still says ${from}.`,
  nextStays: ({ session }: { session: string }) => `Next up stays ${session}.`,
  nextChanges: ({ from, to }: { from: string; to: string }) => `Next up changes from ${from} to ${to}.`,
};

/** The card for writes past the 20-a-message limit (#180). */
export const batchStrings = {
  title: ({ count }: { count: number }) => (count === 1 ? '1 more change' : `${count} more changes`),
  apply: 'Apply',
  note: 'One message can write 20 things before asking.',
  /** The scrolling list of the changes, named for a screen reader. */
  listLabel: 'More changes',
  changed: 'This changed since the card was shown. Check it, then Apply again.',
};
