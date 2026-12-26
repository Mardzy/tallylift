// The screens the visual and accessibility specs both open: SHOTS lists each screen and how to reach it, MODES the
// settings each is shown in. Add a screen here and both specs pick it up.
import { expect, type Locator, type Page } from '@playwright/test';
import { mockChat } from '../chat-mock';
import { APP_VERSION, filterSheet, forceCrash } from '../helpers';

/** The version every screenshot shows, whatever the app's real version is, so a release PR (which only changes the version) never changes a screenshot. */
export const SHOT_VERSION = '0.1.0';

/** Replace the app's version, wherever it is written on the page, with SHOT_VERSION. Call after the screen is open, before the picture. */
export const pinVersion = (page: Page) =>
  page.evaluate(
    ([real, pinned]) => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode())
        if (node.nodeValue?.includes(real!)) node.nodeValue = node.nodeValue.split(real!).join(pinned!);
    },
    [APP_VERSION, SHOT_VERSION],
  );

export const MODES = {
  light: {},
  'dark-left': { theme: 'dark', leftHanded: true },
} as const;

/** Frozen clock on the sample data's planned day, so "today" never moves. */
export const NOW = new Date('2026-12-11T09:00:00');
/** A planned day a few days after NOW. Fixed text, not `Date.now()` (real time, outside the page's fixed clock): the sheet says "in N days", so a moving day moved the screenshot every day. */
const UPCOMING_DAY = '2026-12-30';

/**
 * `full`: capture the whole scrolled page, not just the first screen. `part`: capture only this element.
 * `key`: also capture it at every other size, not just phone portrait.
 */
export type Shot = {
  name: string;
  tag: string;
  open: (page: Page) => Promise<void>;
  full?: boolean;
  part?: (page: Page) => Locator;
  key?: true;
  /**
   * A selector the visual spec hides (display: none) before the picture, for content that changes without a code change: the What's new
   * list is the bundled CHANGELOG.md, which every release changes. The accessibility scan still sees it; WhatsNewScreen.test.tsx covers its rendering.
   */
  hideForShot?: string;
  /** Skip at this width and wider, where the screen is never shown (More, from 1024 px, is the sidebar). */
  skipFrom?: number;
};

/** Tags for a test: its silo, plus @key when every size takes it. */
export const tags = (tag: string, key?: true) => (key ? [tag, '@key'] : [tag]);

/**
 * Open a screen at its top. A hash change keeps the window's scroll from the screen before (Today, scrolled by the
 * clicks that start the sample on a short window, as in phone landscape), which made screenshots differ between runs.
 */
export const goto = async (page: Page, hash: string) => {
  await page.goto(`/#/${hash}`);
  await page.evaluate(() => window.scrollTo(0, 0));
};
const go = (hash: string) => (page: Page) => goto(page, hash);

/**
 * Park the pointer on the page's top-left corner, where nothing is interactive. The click that started the sample
 * leaves it wherever the button was, and whichever control ends up under it when the screen is laid out is drawn
 * hovered, or not, depending on timing (e.g. "Build my own" or "I'm not sure yet" in the wizard).
 */
export const parkPointer = (page: Page) => page.mouse.move(0, 0);

/**
 * Wait until the page behind has finished re-laying out, then put it back at its top. Undoing a logged set changes
 * the Train screen under the chat while the shot is being taken, so its height shrank (and the browser clamped its
 * scroll) a moment before or after the screenshot, shifting the whole screen by a row from run to run.
 */
const settleLayout = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>(resolve => {
        const el = document.scrollingElement!;
        let last = '';
        let stable = 0;
        const tick = () => {
          const now = `${el.scrollHeight}/${el.scrollTop}`;
          stable = now === last ? stable + 1 : 0;
          last = now;
          if (stable < 30) return requestAnimationFrame(tick);
          el.scrollTo(0, 0);
          requestAnimationFrame(() => resolve());
        };
        tick();
      }),
  );

const openChat = (page: Page) =>
  page.evaluate(async () =>
    (await import(/* @vite-ignore */ '/src/features/chat/useChatStore' + '.ts')).chatStore.getState().open(),
  );

export const HIDE_VIEWPORT_SCROLLBAR = 'html { scrollbar-width: none; } html::-webkit-scrollbar { display: none; }';

export const SHOTS: Shot[] = [
  // Silo 3: Train
  { name: 'train-planned', key: true, tag: '@train', open: go('today'), full: true },
  {
    name: 'train-set-logged',
    tag: '@train',
    full: true,
    open: async page => {
      await page.getByRole('button', { name: 'Log set 1' }).click();
      const toast = page.getByRole('status', { name: 'Notification' }).filter({ hasText: 'Saved set 1' });
      await expect(toast).toBeVisible();
      await toast.waitFor({ state: 'detached', timeout: 15_000 }); // the toast stays 7 s
    },
  },
  {
    name: 'train-complete',
    key: true,
    tag: '@train',
    full: true,
    open: async page => {
      await page.getByRole('button', { name: 'Mark exercise done' }).click();
      await page.locator('ol[aria-label=Exercises] > li').nth(1).getByRole('button').first().click();
      await page.getByRole('button', { name: 'Mark exercise done' }).click();
      await expect(page.getByText('Session complete')).toBeVisible();
    },
  },
  { name: 'quick-add', tag: '@train', open: go('profile/quick-add') },
  { name: 'log-workout', tag: '@train', open: go('oneoff') },
  { name: 'add-activity', tag: '@train', open: go('activity') },
  { name: 'calendar', tag: '@train', open: go('today/calendar'), key: true },
  {
    name: 'add-activity-problems',
    tag: '@train',
    open: async page => {
      await goto(page, 'activity');
      await page.getByRole('button', { name: 'Save' }).click();
      await expect(page.getByText('Give the activity a name')).toBeVisible();
    },
  },
  {
    // One activity saved first, so the "Used before" buttons show.
    name: 'add-activity-chips',
    tag: '@train',
    open: async page => {
      await goto(page, 'activity');
      await page.getByRole('textbox', { name: 'Activity' }).fill('Hockey');
      await page.getByRole('textbox', { name: 'Minutes' }).fill('60');
      await page.getByRole('button', { name: 'Save' }).click();
      await expect(page).toHaveURL(/#\/today$/);
      await page.reload(); // the saved folder is read again, and the "added" toast (7 s on screen) is gone
      await goto(page, 'activity');
      await expect(page.getByRole('button', { name: 'Hockey, 60 minutes last time' })).toBeVisible();
    },
  },
  {
    // A day with only activities, opened from Results' day link.
    name: 'day-activities',
    tag: '@train',
    open: async page => {
      await goto(page, 'activity');
      await page.getByRole('textbox', { name: 'Activity' }).fill('Spin');
      await page.getByRole('textbox', { name: 'Minutes' }).fill('45');
      await page.getByRole('textbox', { name: 'Calories (optional)' }).fill('520');
      await page.getByRole('textbox', { name: 'Notes (optional)' }).fill('hard class');
      await page.getByRole('button', { name: 'Save' }).click();
      await expect(page).toHaveURL(/#\/today$/);
      await page.reload(); // the saved folder is read again, and the "added" toast (7 s on screen) is gone
      const today = await page.evaluate(() => {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      });
      await goto(page, `history/${today}`);
      await expect(page.getByRole('region', { name: 'Activities' })).toBeVisible();
    },
  },
  {
    name: 'log-workout-copied',
    tag: '@train',
    full: true,
    open: async page => {
      await goto(page, 'oneoff');
      await page.getByLabel('Copy a session').selectOption({ index: 1 });
      await expect(page.getByRole('group', { name: 'Exercise 1' })).toBeVisible();
    },
  },
  {
    name: 'train-plan-sheet',
    tag: '@train',
    open: async page => {
      await goto(page, 'today');
      await page.getByRole('button', { name: 'More actions' }).click();
      await page.getByRole('menuitem', { name: 'Plan a session' }).click();
      await expect(page.getByRole('dialog', { name: 'Plan a session' })).toBeVisible();
    },
  },
  {
    name: 'train-upcoming-sheet',
    tag: '@train',
    open: async page => {
      await goto(page, 'today');
      await page.getByRole('button', { name: 'More actions' }).click();
      await page.getByRole('menuitem', { name: 'Plan a session' }).click();
      const plan = page.getByRole('dialog', { name: 'Plan a session' });
      await plan.getByLabel('Day').fill(UPCOMING_DAY);
      await plan.getByRole('button', { name: 'Plan it' }).click();
      await expect(plan).toBeHidden();
      await page.getByRole('button', { name: 'More actions' }).click();
      await page.getByRole('menuitem', { name: 'Upcoming plans' }).click();
      await expect(page.getByRole('dialog', { name: 'Upcoming plans' })).toBeVisible();
    },
  },
  {
    name: 'train-upcoming-change-day',
    tag: '@train',
    open: async page => {
      await goto(page, 'today');
      await page.getByRole('button', { name: 'More actions' }).click();
      await page.getByRole('menuitem', { name: 'Plan a session' }).click();
      const plan = page.getByRole('dialog', { name: 'Plan a session' });
      await plan.getByLabel('Day').fill(UPCOMING_DAY);
      await plan.getByRole('button', { name: 'Plan it' }).click();
      await expect(plan).toBeHidden();
      await page.getByRole('button', { name: 'More actions' }).click();
      await page.getByRole('menuitem', { name: 'Upcoming plans' }).click();
      await page.getByRole('button', { name: /^Change day of/ }).click();
      await expect(page.getByRole('dialog', { name: 'Change day' })).toBeVisible();
    },
  },
  {
    name: 'train-upcoming-change-session',
    tag: '@train',
    open: async page => {
      await goto(page, 'today');
      await page.getByRole('button', { name: 'More actions' }).click();
      await page.getByRole('menuitem', { name: 'Plan a session' }).click();
      const plan = page.getByRole('dialog', { name: 'Plan a session' });
      await plan.getByLabel('Day').fill(UPCOMING_DAY);
      await plan.getByRole('button', { name: 'Plan it' }).click();
      await expect(plan).toBeHidden();
      await page.getByRole('button', { name: 'More actions' }).click();
      await page.getByRole('menuitem', { name: 'Upcoming plans' }).click();
      await page.getByRole('button', { name: /^Change session of/ }).click();
      await expect(page.getByRole('dialog', { name: 'Change session' })).toBeVisible();
    },
  },
  {
    // The planned day is gone and the last one is finished: Train offers the next session and writes nothing yet.
    name: 'train-up-next',
    tag: '@train',
    open: async page => {
      await page.evaluate(async () => {
        // The demo only stores its files after a first write; until then they are the bundled sample.
        const sample = '/src/data/sample.ts';
        const stored = localStorage.getItem('tallylift.demoFiles');
        const files = stored
          ? (JSON.parse(stored) as Record<string, string>)
          : { ...((await import(/* @vite-ignore */ sample)) as { sampleFiles: Record<string, string> }).sampleFiles };
        for (const k of Object.keys(files)) if (k.endsWith('/log/2026-12-11.md')) delete files[k];
        localStorage.setItem('tallylift.demoFiles', JSON.stringify(files));
      });
      await goto(page, 'today');
      await page.reload();
      await expect(page.getByRole('heading', { name: /^Up next: / })).toBeVisible();
    },
  },

  // Silo 4: Results
  { name: 'results', key: true, tag: '@results', open: go('history') },
  { name: 'results-past-day', key: true, tag: '@results', open: go('history/2026-12-08'), full: true },
  { name: 'results-day-none', tag: '@results', open: go('history/2020-01-01') },
  { name: 'results-review', key: true, tag: '@results', open: go('history/review/2026-W50'), full: true },
  // Silo 5: library, splits, first run
  { name: 'exercises', key: true, tag: '@library', open: go('exercises') },
  {
    name: 'exercises-filter-sheet',
    key: true,
    tag: '@library',
    open: async page => {
      await goto(page, 'exercises');
      await page.getByRole('button', { name: 'Filter' }).click();
      await expect(filterSheet(page)).toBeVisible();
    },
  },
  {
    name: 'exercise-detail',
    key: true,
    tag: '@library',
    full: true,
    open: go('exercises/' + encodeURIComponent('Underhand Lat Pulldown')),
  },
  { name: 'exercise-form', key: true, tag: '@library', open: go('exercises/new'), full: true },
  { name: 'splits', key: true, tag: '@splits', open: go('splits'), full: true },
  { name: 'split-session', key: true, tag: '@splits', open: go('splits/' + encodeURIComponent('Pull A')), full: true },
  { name: 'split-form', key: true, tag: '@splits', open: go('splits/~edit'), full: true },
  { name: 'session-form', tag: '@splits', open: go('splits/new'), full: true },
  { name: 'slot-form', tag: '@splits', open: go('splits/' + encodeURIComponent('Pull A') + '/slot/0-0'), full: true },
  { name: 'popular-splits', tag: '@splits', open: go('splits/~popular'), full: true },
  { name: 'wizard', key: true, tag: '@first-run', open: go('build'), full: true },
  {
    name: 'wizard-sessions',
    tag: '@first-run',
    open: async page => {
      await goto(page, 'build');
      await page.getByRole('radio', { name: /not sure yet/ }).click();
      await expect(page.getByText('Step 2 of 3')).toBeVisible();
    },
  },
  {
    name: 'wizard-check',
    tag: '@first-run',
    full: true,
    open: async page => {
      await goto(page, 'build');
      await page.getByRole('radio', { name: /not sure yet/ }).click();
      await page.getByRole('button', { name: 'Next' }).click();
      await expect(page.getByText('Step 3 of 3')).toBeVisible();
    },
  },
  // Silo 6: profile and settings
  { name: 'profile', key: true, tag: '@profile', open: go('profile'), full: true },
  {
    name: 'profile-filled',
    tag: '@profile',
    full: true,
    open: async page => {
      const saved = async (text: string) => {
        await expect(page.getByText(text).first()).toBeVisible();
        await expect(page.getByText(text)).toHaveCount(0, { timeout: 15000 }); // the toast is announced and shown: two nodes
      };
      await goto(page, 'profile/edit');
      await page.getByLabel('Date of birth', { exact: true }).fill('15/06/1990');
      await page.getByLabel('Height').fill('180');
      await page.getByLabel('Goals').fill('Pull-up x 10\nBench 100 kg');
      await page.getByRole('button', { name: 'Save changes' }).click();
      await saved('Profile saved');
      await goto(page, 'profile/weight/new');
      await page.getByLabel('Weight (kg)').fill('80');
      await page.getByRole('button', { name: 'Add entry' }).click();
      await saved('Entry added');
      await goto(page, 'profile/measurements/new');
      await page.getByLabel('Waist (cm)').fill('84.5');
      await page.getByRole('button', { name: 'Add entry' }).click();
      await saved('Measurements added');
      await goto(page, 'profile');
      await expect(page.getByRole('region', { name: 'Measurements' })).toContainText('Waist 84.5 cm');
    },
  },
  { name: 'profile-edit', tag: '@profile', open: go('profile/edit'), full: true },
  { name: 'settings', key: true, tag: '@profile', open: go('more/settings'), full: true },
  // Silo 7: shell
  { name: 'bar', tag: '@shell', open: go('today'), part: page => page.getByRole('navigation', { name: 'Main' }) },
  {
    name: 'bar-more-active',
    tag: '@shell',
    open: go('splits'),
    part: page => page.getByRole('navigation', { name: 'Main' }),
  },
  { name: 'more', key: true, tag: '@shell', open: go('more'), skipFrom: 1024 },
  { name: 'about', key: true, tag: '@shell', open: go('more/about') },
  {
    name: 'about-licences',
    tag: '@shell',
    open: async page => {
      await goto(page, 'more/about/licences');
      // The screen is a lazy chunk: wait for it before the picture is taken.
      await expect(page.getByRole('heading', { name: 'Open-source licences' })).toBeVisible();
    },
  },
  {
    name: 'about-whats-new',
    tag: '@shell',
    hideForShot: '.tl-WhatsNew',
    open: async page => {
      await goto(page, 'more/about/whats-new');
      // The screen is a lazy chunk: wait for it before the picture is taken.
      await expect(page.getByRole('heading', { name: "What's new" })).toBeVisible();
    },
  },
  {
    name: 'crash',
    key: true,
    tag: '@shell',
    open: async page => {
      await forceCrash(page);
      await expect(page.getByRole('heading', { name: 'Something went wrong' })).toBeVisible();
    },
  },
  // The AI coach (#168, #174): the empty chat, and a short conversation over a mocked Claude. Opened through the
  // store (the button comes with #130).
  {
    name: 'chat-surface',
    key: true,
    tag: '@chat',
    open: async page => {
      await goto(page, 'today');
      await mockChat(page, []);
      await openChat(page);
      await expect(page.getByRole('textbox', { name: 'Message the AI coach' })).toBeVisible();
    },
  },
  {
    name: 'chat-conversation',
    key: true,
    tag: '@chat',
    open: async page => {
      await goto(page, 'today');
      await mockChat(page, [
        { tools: [['log_sets', { sets: [{ load: 80, reps: 8 }] }]] },
        { text: 'Logged 80 kg for 8 on your first exercise. Ready for set 2.' },
      ]);
      await openChat(page);
      await page.getByRole('textbox', { name: 'Message the AI coach' }).fill('80 for 8');
      await page.getByRole('button', { name: 'Send' }).click();
      await expect(page.getByText('Ready for set 2.')).toBeVisible();
      // The logged set shows in Train behind the chat. Where the chat is a side panel (1440 px and up) the window can
      // scroll as that page grows, and how far depends on timing: wait for the row, then put the window at its top
      // and check it stays there, so the shot never depends on when the browser scrolled.
      await expect(page.getByText('80 × 8')).toBeVisible();
      // Ten frames in a row at the top: a frame count, not a pause, so a slow runner simply takes longer.
      await page.evaluate(
        () =>
          new Promise<void>(done => {
            let still = 0;
            const frame = () => {
              if (window.scrollY === 0) still += 1;
              else {
                still = 0;
                window.scrollTo(0, 0);
              }
              if (still >= 10) done();
              else requestAnimationFrame(frame);
            };
            frame();
          }),
      );
    },
  },
  // The action line after Undo (#175): the Undone line. The line before Undo is in `chat-conversation`.
  {
    name: 'chat-undone',
    key: true,
    tag: '@chat',
    open: async page => {
      await goto(page, 'today');
      await mockChat(page, [
        { tools: [['log_sets', { sets: [{ load: 80, reps: 8 }] }]] },
        { text: 'Logged 80 kg for 8 on your first exercise.' },
      ]);
      await openChat(page);
      await page.getByRole('textbox', { name: 'Message the AI coach' }).fill('80 for 8');
      await page.getByRole('button', { name: 'Send' }).click();
      await expect(page.getByText('on your first exercise.')).toBeVisible();
      await page.getByRole('button', { name: /^Undo/ }).click();
      await expect(page.getByText('Undone')).toBeVisible();
      await settleLayout(page);
    },
  },
  // The confirm card (#176): numbers that weren't typed wait for Apply; Cancel leaves the Cancelled line.
  ...(['chat-confirm', 'chat-cancelled'] as const).map((name): Shot => ({
    name,
    key: true,
    tag: '@chat',
    open: async page => {
      await goto(page, 'today');
      await mockChat(page, [
        { tools: [['log_sets', { sets: [{ load: 77, reps: 7 }] }]] },
        { text: 'Left it as it was.' },
      ]);
      await openChat(page);
      await page.getByRole('textbox', { name: 'Message the AI coach' }).fill('same as last time');
      await page.getByRole('button', { name: 'Send' }).click();
      await expect(page.getByRole('group', { name: /77 kg × 7/ })).toBeVisible();
      // The card shows before the turn has paused: wait for Send to come back from Stop, or the shot races it.
      await expect(page.getByRole('button', { name: 'Send' })).toBeVisible();
      if (name === 'chat-cancelled') {
        await page.getByRole('button', { name: 'Cancel' }).click();
        await expect(page.getByText('Left it as it was.')).toBeVisible();
      }
      // Opening the card scrolls the Train screen behind by a row or not, depending on timing (desktop and wider show it).
      await settleLayout(page);
    },
  })),
  // The split card (#178): six sessions scroll inside the card; after Start this split, its line has Open.
  ...(['chat-split', 'chat-split-started'] as const).map((name): Shot => ({
    name,
    tag: '@chat',
    open: async page => {
      await goto(page, 'today');
      const lift = (exercise: string) => ({ exercise, sets: 3, reps: { min: 8, max: 12 }, load: 40 });
      const sessions = Array.from({ length: 6 }, (_, i) => ({
        name: `Day ${i + 1}`,
        exercises: ['Barbell Bench Press', 'Barbell Row', 'Cable Curl'].map(lift),
      }));
      const split = { name: 'Six day grind', rotation: sessions.map(x => x.name), sessions };
      await mockChat(page, [{ tools: [['create_split', split]] }, { text: 'Started your split.' }]);
      await openChat(page);
      await page.getByRole('textbox', { name: 'Message the AI coach' }).fill('build me a six day split');
      await page.getByRole('button', { name: 'Send' }).click();
      await expect(page.getByRole('group', { name: /Six day grind/ })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Send' })).toBeVisible();
      if (name === 'chat-split-started') {
        await page.getByRole('button', { name: 'Start this split' }).click();
        await expect(page.getByText('Started your split.')).toBeVisible();
      }
    },
  })),
  // The session diff card and the rotation card (#179): − and + lines, and where next up lands.
  ...(['chat-session-diff', 'chat-rotation'] as const).map((name): Shot => ({
    name,
    tag: '@chat',
    open: async page => {
      await goto(page, 'today');
      const lift = (exercise: string, sets: number, rpe: string, notes: string) => ({
        exercise,
        sets,
        reps: { min: 6, max: 10 },
        rpe,
        notes,
      });
      const edit = {
        session: 'Pull A',
        name: 'Pull A',
        exercises: [
          lift('Underhand Lat Pulldown', 3, '10', 'Set 3 after 30 s rest'),
          lift('Cable Curl', 3, '9', 'Flat bar'),
        ],
      };
      const tool =
        name === 'chat-session-diff' ? ['upsert_session', edit] : ['set_rotation', { sessions: ['Push A', 'Pull A'] }];
      await mockChat(page, [{ tools: [tool as [string, unknown]] }, { text: 'Changed it.' }]);
      await openChat(page);
      await page.getByRole('textbox', { name: 'Message the AI coach' }).fill('change my split');
      await page.getByRole('button', { name: 'Send' }).click();
      await expect(page.getByRole('group', { name: /^Change / })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Send' })).toBeVisible();
    },
  })),
  // The batch card (#180): 32 set writes in one message, 20 apply and 12 wait on one card with a scrolling list.
  {
    name: 'chat-batch',
    tag: '@chat',
    open: async page => {
      await goto(page, 'today');
      const set = ['log_sets', { exercise: 'Cable Curl', sets: [{ load: 80, reps: 8 }] }] as [string, unknown];
      await mockChat(page, [{ tools: Array.from({ length: 32 }, () => set) }, { text: 'Done.' }]);
      await openChat(page);
      await page.getByRole('textbox', { name: 'Message the AI coach' }).fill('log 80 for 8, again and again');
      await page.getByRole('button', { name: 'Send' }).click();
      await expect(page.getByRole('group', { name: '12 more changes' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Send' })).toBeVisible();
    },
  },
];
