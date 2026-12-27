import { MODEL_NAMES, type ModelId } from '../../shared/coach';

const MODEL_HINTS: Record<ModelId, string> = {
  'claude-opus-5-5': 'Default. Best for building and changing splits',
  'claude-sonnet-5-5': 'Faster, costs less',
  'claude-haiku-5-5': 'Fastest and cheapest; fine for logging sets',
};
const KEY_STEPS = [
  { before: 'Make a ', link: 'Claude Console', after: ' account.' },
  { before: '', link: 'Add credits', after: '.' },
  { before: '', link: 'Create an API key', after: ' and copy it.' },
] as const;

export const strings = {
  title: 'AI coach',
  back: 'Back',
  menuHint: 'Log and change things by typing',

  // The settings screen, #/more/coach
  ready: 'Ready',
  notSetUp: 'Not set up',
  statusReady: ({ model, ending }: { model: string; ending: string }) => `${model} · key ending ${ending}`,
  keyUnavailable: 'Key unavailable',
  statusKeyUnavailable: 'The key could not be read from this device. Close and open the app to try again.',
  statusNotSetUp: 'Add your own Anthropic API key to turn it on',
  setUp: 'Set up the AI coach',
  keyHeader: 'API key',
  replaceKey: 'Replace key',
  replaceKeyHint: 'Paste a new key; it is checked before it is saved',
  removeKey: 'Remove key',
  removeKeyHint: 'The AI coach stops until you add one',
  removeAction: 'Remove',
  modelHeader: 'Model',
  modelLabel: 'Model',
  spendHeader: 'Estimated spend',
  spendMonth: 'This month',
  spendSince: ({ day }: { day: string | null }) =>
    day
      ? `Since ${new Date(`${day}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`
      : 'In total',
  /** An amount in US dollars, as Anthropic bills. */
  usd: (amount: number) => (amount > 0 && amount < 0.01 ? 'under $0.01' : `$${amount.toFixed(2)}`),
  spendNote:
    'An estimate from what this device has sent, at list prices. It leaves out tax, and other devices or apps using your key.',
  spendConsole: 'Your balance and bill in the Claude Console',
  helpHeader: 'Help',
  aboutRow: 'About the AI coach',
  aboutRowHint: 'What it does, what it costs, what it sends',
  separate: 'The AI coach is separate from the coach plugin that writes your program and weekly reviews.',
  removeTitle: 'Remove your API key?',
  removeText:
    'The AI coach stops working, and its button is hidden, until you add a key again. Your training data is not touched.',
  removeCancel: 'Cancel',
  removeConfirm: 'Remove key',
  removedToast: 'Key removed from this device',
  removeFailedToast: 'Could not remove the key from this device. Try again.',
  saveFailed: 'The key is good but could not be saved on this device. Try again.',
  /** Linux without a Secret Service (#716). */
  noSecretService:
    'This computer has no secret service running (such as GNOME Keyring or KWallet), so TallyLift has nowhere safe to keep the key. Nothing was saved. Start one and try again.',

  modelName: (model: ModelId) => MODEL_NAMES[model],
  modelHint: (model: ModelId) => MODEL_HINTS[model],

  // The key form, #/more/coach/key
  addKeyTitle: 'Add your API key',
  replaceKeyTitle: 'Replace API key',
  keyLabel: 'Anthropic API key',
  keyHint:
    'Starts with sk-ant-. It is stored only on this device, never in your data or synced, and sent only to Anthropic.',
  checkAndSave: 'Check and save',
  checking: 'Checking…',
  cancel: 'Cancel',
  noKeyYet: "Don't have a key?",
  howToGet: 'How to get one',
  sentenceEnd: '.',
  badKey: "Anthropic didn't accept this key. Copy it again from the Claude Console; it starts with sk-ant-.",
  wrongKeyFormat:
    'That is not an Anthropic key, so nothing was sent. Copy it again from the Claude Console; it starts with sk-ant-.',
  offline: "Couldn't reach Anthropic. Check your connection and try again; nothing was saved.",
  otherError: "Couldn't check the key just now. Try again in a moment; nothing was saved.",
  savedToast: 'Key checked. The AI coach is ready',
  replacedToast: 'Key replaced',

  // About the AI coach, #/more/coach/about
  aboutTitle: 'About the AI coach',
  getStarted: 'Get started',
  doesTitle: 'What it does',
  doesText:
    'Type what you did or what you want, on any screen: "50 for 10, then 50 for 7", "swap Cable Curl for Hammer Curl", "weighed 82.4 today", "what did I lift last Push day?". It logs sets, changes your split, adds bodyweight and measurements, and answers questions about your training.',
  doesRule:
    'Numbers you type are saved straight away, with Undo. Changes to your split and anything it deletes wait for you to tap Apply.',
  keyTitle: 'Your own API key',
  keyText:
    'The AI coach is Claude, called with your own Anthropic API key. Each message is billed to your Anthropic API account, pay as you go from prepaid credits.',
  keyNotPlan: "It isn't part of a Claude Pro or Max subscription",
  keyNotPlanRest: ", and a claude.ai subscription doesn't cover it.",
  costTitle: 'What it costs',
  costText:
    'You pay Anthropic for each message, as you go. What a message costs depends on the model you pick and on how much it has to read and write, so a long task such as building a split costs more than logging a set. Opus costs the most, Haiku the least. AI coach settings shows an estimate of what this device has spent; Anthropic shows your actual spend and balance in its Console. TallyLift cannot tell you the cost before you send a message, and it does not cap your spend. Set a spend limit in the Claude Console before you start.',
  optionalTitle: "It's optional",
  optionalText: 'Everything else in TallyLift works without a key.',
  getKeyTitle: 'How to get a key',
  /** The three steps to a key, in order: the text around each link. */
  getKeyStep: (n: 0 | 1 | 2) => KEY_STEPS[n],
  limitPre: 'Set a ',
  limit: 'monthly spend limit',
  limitMid: " so it can't cost more than you expect, and ",
  topUp: 'top up',
  limitPost: ' when credits run low.',
  privacyTitle: 'Privacy',
  privacyText:
    "Your messages are sent to Anthropic, together with what the AI coach looks up to answer them: your logged sets and notes, splits and exercises, and, when it needs them, your profile (birth date, age, height, goals), bodyweight, body measurements and weekly reviews. Do not type anything you do not want Anthropic to receive. Anthropic is a separate company with its own terms and privacy policy. The conversation is not saved in TallyLift once you close the app. The key is kept in this device's protected key storage, never in your data folder or on GitHub, and is sent only to Anthropic. Remove it at any time in AI coach settings. On Android the mic button uses your phone's own speech recognition: TallyLift does not record or keep the sound. Android turns it into text on the phone when it can, otherwise through the speech service your phone uses (usually Google's). The text goes to Anthropic only when you press Send.",
};
