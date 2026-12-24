export const strings = {
  /** The About group header and the docs/disclaimer.md heading. */
  title: 'Health and safety',
  /** The notice on the welcome screen, above Get started. */
  noticeTitle: 'Before you start',
  noticeText:
    'TallyLift is a training log, not medical advice. Check with a doctor before you start or change an exercise program. Stop if you feel pain, dizziness or shortness of breath. You train at your own risk.',
  /** Said under the notice: Get started is the agreement. */
  noticeAgree:
    'By tapping Get started you agree to the full Health and safety text, which you can open under this notice. TallyLift is for adults.',
  /** The expander on the welcome screen that shows the full text before the person agrees. */
  readFull: 'Read the full Health and safety text',
  /** Shown on launch when the agreed wording is older than the current one. */
  updatedTitle: 'Health and safety has changed',
  /** Said in the re-ask dialog, after the short notice, so the person knows why they are asked. */
  updatedChanged:
    'It now covers the AI coach, the limit of liability, your data and backups, who TallyLift is for and who makes it. Tapping I understand means you agree to the Health and safety text.',
  updatedRead: 'Read the full text',
  updatedAgree: 'I understand',
  sections: {
    advice: {
      heading: 'Not medical or professional advice',
      text: "TallyLift and everything it shows you, including suggested weights, reps, splits, plans and progress notes, are for general information and record keeping. They are not medical, health, nutrition or professional coaching advice, and they don't replace a qualified professional who knows you.",
    },
    doctor: {
      heading: 'Talk to a doctor first',
      text: 'Check with a doctor or other qualified health professional before you start a new exercise program or change your training, especially if you have a medical condition or injury, are pregnant, or take medication.',
    },
    body: {
      heading: 'Listen to your body',
      text: "Stop right away and get medical help if you feel pain, chest pain or tightness, dizziness, faintness or shortness of breath. If you feel unwell, call your local emergency number. If you have recently had surgery or an injury, ask a professional before you lift. Warm up, use good technique, use a spotter or safety equipment for heavy lifts, and don't lift beyond your ability.",
    },
    risk: {
      heading: 'Your choices, your risk',
      text: 'Exercise carries a risk of injury. You decide what you lift and how, and you use TallyLift and follow any suggestion in it at your own risk.',
    },
    coach: {
      heading: 'The AI coach can be wrong',
      text: 'The AI coach is an AI model. It can misunderstand you, make mistakes, or suggest something that is wrong or unsafe for you. It is not a doctor or physiotherapist and does not know your health or injuries. Check what it logs, changes or deletes, and check any weight or plan it suggests before you lift. Most changes can be undone with Undo, but not every one can.',
    },
    guarantee: {
      heading: 'No guarantees',
      text: 'TallyLift is provided "as is". TallyLift doesn\'t promise any result, or that its numbers (suggested loads, calculations, unit conversions) are correct or that it is free of errors. Check the numbers before you load the bar.',
    },
    liability: {
      heading: 'Limit of liability',
      text: 'TallyLift is free and is provided "as is" and "as available", without warranties of any kind. To the extent the law allows, TallyLift\'s maker and contributors are not liable for any injury, loss, damage or cost that comes from using the app, acting on what it shows, or using the AI coach. Nothing here limits liability that cannot legally be limited, including for death or personal injury caused by intent or negligence, or any rights you have as a consumer. If a part of this text is not allowed where you live, the rest still applies. The MIT licence covers the source code.',
    },
    data: {
      heading: 'Your data and backups',
      text: "TallyLift keeps your training data in plain files. On Android they are in the app's own storage, which TallyLift does not back up anywhere: uninstalling the app or clearing its data deletes them. Keep your own backup, with GitHub sync or Export my data. An export is a zip you can open on any computer; TallyLift cannot import it back yet. The maker of TallyLift has no copy of your data and cannot recover or delete it for you. To delete everything, delete the app's data, delete your GitHub repository (or its history), and, if you used the AI coach, delete your data at Anthropic under its rules.",
    },
    age: {
      heading: 'Who it is for',
      text: 'TallyLift is for adults (18 and over). It records health-related information such as bodyweight, and the AI coach needs your own account with a paid service. It is not designed for children.',
    },
    who: {
      heading: 'Who makes TallyLift',
      text: "TallyLift is a free, open-source project by its maintainers and contributors. Report a problem or ask a question on the project's Issues page on GitHub (the row under Credits in About opens it). Issues are public: do not post personal data, tokens or keys there. To report a security problem privately, use the Report a vulnerability button on the repository's Security tab.",
    },
    changes: {
      heading: 'Changes',
      text: 'This text may change. When a change affects your rights or risks, TallyLift asks you to read it and agree again.',
    },
  },
};
