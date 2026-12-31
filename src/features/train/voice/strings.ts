export const strings = {
  title: 'Voice workout',
  back: 'Back',
  loading: 'Loading your workout',
  lead: 'Tap, then say what you did, such as "80 for 8". You can also say "what\'s next", "last time" or "undo".',
  mic: 'Speak',
  micStop: 'Stop listening',
  unavailable: 'Voice workout needs a phone with speech recognition, in the Android app.',
  heard: ({ text }: { text: string }) => `Heard: ${text}`,
  confirm: 'Yes, save it',
  cancel: 'No',
  next: ({ exercise, n, load, reps }: { exercise: string; n: number; load: string; reps: string }) =>
    load ? `${exercise}, set ${n}: ${load} for ${reps}.` : `${exercise}, set ${n}: ${reps} reps.`,
  load: ({ load, unit }: { load: string; unit: string }) =>
    /^BW/i.test(load)
      ? load.replace(/^BW/i, 'bodyweight').replace('+', ' plus ').replace('-', ' minus ')
      : `${load} ${unit === 'kg' ? 'kilos' : 'pounds'}`,
  logged: ({ load, reps }: { load: string; reps: number }) => `Logged ${load} for ${reps}.`,
  complete: 'Workout complete.',
  noWorkout: "There is no open workout. Start today's workout on Train first.",
  lastTime: ({ sets }: { sets: string }) => `Last time: ${sets}.`,
  lastSet: ({ load, reps }: { load: string; reps: string }) => `${load} for ${reps}`,
  noLastTime: 'No earlier sets for this exercise.',
  undone: 'Removed the last set.',
  nothingToUndo: 'Nothing to undo.',
  unusual: ({ load, reps }: { load: string; reps: number }) => `${load} for ${reps}. Did you mean that? Say yes or no.`,
  dropped: 'Nothing saved.',
  unclearNumbers: 'Say it with "for", as in "10 for 8".',
  notUnderstood: "Didn't catch that. Tap and say it again.",
  needLoad: 'Say the weight too, such as "80 for 8".',
  failed: "That didn't save. Check the workout on Train.",
  micDenied: 'TallyLift is not allowed to use the microphone.',
};
