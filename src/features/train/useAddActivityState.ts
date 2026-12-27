// Add activity: a run, a spin class, a hockey game, logged for today in the day's `## Cardio`. Every await and store
// call of the screen.
import { useEventCallback } from '@fluentui/react-components';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { z } from 'zod';
import { formatActivity, rememberedActivities, type ActivityInput, type RememberedActivity } from '../../../lib/cardio';
import { makeRoomForActivity } from '../../../lib/commands/plans';
import { formatDate, todayIso } from '../../../lib/dates';
import { bumpForActivity } from '../../../lib/plans';
import type { WritableStore } from '../../../lib/store/fs-store';
import { replaceRoute, stepBackTo, useDirtyGuard } from '../../shared/forms';
import { useSettingsStore } from '../../shared/settings';
import { showToast } from '../../toast';
import { activityOf, activityProblems, EMPTY_FORM, type ActivityForm, type ActivityProblem } from './activity';
import { strings } from './strings';

export interface AddActivityOptions {
  store: WritableStore;
  /** Where Back goes. */
  back: string | null;
  /** The day to start on (from the calendar); saving then goes back there. A past or unreadable day means today. */
  day?: string;
}

const TODAY = '#/today';
/** Where a save goes: Train, or the calendar on the day saved, in place of this form, so Back does not reopen it. */
const leave = (day: string | undefined, date: string) => {
  if (!day) return void (location.hash = TODAY);
  const calendar = `#/today/calendar/${date}`;
  // Stepping back when the calendar is already there on this day, or Back would show the same day twice.
  if (!stepBackTo(calendar)) replaceRoute(calendar);
};
const text = strings.addActivity;

const startDay = (day: string | undefined) =>
  z.iso.date().safeParse(day).success && day! >= todayIso() ? day! : todayIso();

/** Something was typed or the day was picked: leaving would lose it. */
const changed = (form: ActivityForm, date: string, day: string | undefined) =>
  Object.values(form).some(v => v.trim() !== '') || date !== startDay(day);

/** The session on `date` that an activity there would move along (a day after today, a plan nobody started), if any. */
function usePlannedOn(store: WritableStore, date: string): string | null {
  const logs = useQuery({
    queryKey: ['data', 'activityDays'],
    queryFn: async () => store.readLogs(await store.defaultAthlete()),
  });
  return logs.data && bumpForActivity(logs.data, date, todayIso()).length ? (logs.data[date]?.session ?? null) : null;
}

/**
 * Write the activity on `date`. A planned session on that day moves along first (bump, don't skip); the activity is
 * written only when it did. Returns the toast text, or null when a plan would not move and nothing was written.
 */
async function writeActivity(store: WritableStore, date: string, activity: ActivityInput, planned: string | null) {
  const athlete = await store.defaultAthlete();
  const room = await makeRoomForActivity(store, { athlete, units: 'metric', today: todayIso() }, date);
  if (!room.ok) return null;
  await store.appendActivity(athlete, date, activity);
  const moved = room.moves.length > 0 && planned;
  return moved ? text.savedMoved({ name: activity.name, session: planned }) : text.saved(activity.name);
}

/** The names used before, read from the logs' own Cardio lines. Starts with `data`, so a save reads them again. */
function useRememberedNames(store: WritableStore): RememberedActivity[] {
  const names = useQuery({
    queryKey: ['data', 'rememberedActivities'],
    queryFn: async () => rememberedActivities(await store.readLogs(await store.defaultAthlete())),
  });
  return names.data ?? [];
}

export function useAddActivityState({ store, back, day }: AddActivityOptions) {
  const mirrored = useSettingsStore(s => s.leftHanded);
  const client = useQueryClient();
  const remembered = useRememberedNames(store);
  const [date, setDate] = React.useState(() => startDay(day));
  const [form, setForm] = React.useState<ActivityForm>(EMPTY_FORM);
  const [problems, setProblems] = React.useState<ActivityProblem[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const saving = React.useRef(false);

  const set = (field: keyof ActivityForm) => (_: unknown, d: { value: string }) => {
    setForm(f => ({ ...f, [field]: d.value }));
    setProblems(p => p.filter(x => x !== field));
  };
  const onName = useEventCallback(set('name'));
  const onMinutes = useEventCallback(set('minutes'));
  const onCalories = useEventCallback(set('calories'));
  const onNote = useEventCallback(set('note'));
  const onDate = useEventCallback((_: unknown, d: { value: string }) => {
    setDate(d.value);
    setProblems(p => p.filter(x => x !== 'date'));
  });
  const planned = usePlannedOn(store, date);
  const guard = useDirtyGuard(changed(form, date, day));
  const onPick = useEventCallback((a: RememberedActivity) => {
    setForm(f => ({
      ...f,
      name: a.name,
      minutes: String(a.minutes),
      calories: a.calories === null ? '' : String(a.calories),
    }));
    setProblems([]);
    setError(null);
  });
  const save = useEventCallback(async () => {
    if (saving.current) return;
    const found = activityProblems(form);
    if (!date || date < todayIso()) found.push('date');
    setProblems(found);
    if (found.length) return setError(null);
    setError(null);
    saving.current = true;
    setBusy(true);
    try {
      const activity = activityOf(form);
      formatActivity(activity); // refuses a name the coach would read differently, before anything is written
      const saved = await writeActivity(store, date, activity, planned);
      await client.invalidateQueries({ queryKey: ['data'] });
      if (!saved) return setError(text.roomRefused);
      showToast(saved);
      guard.release();
      leave(day, date);
    } catch (e) {
      setError(strings.notSaved(e instanceof Error ? e.message : String(e)));
    } finally {
      saving.current = false;
      setBusy(false);
    }
  });

  return {
    form,
    date,
    planned,
    plannedOn: planned ? formatDate(date) : null,
    remembered,
    problems,
    error,
    busy,
    mirrored,
    guard,
    back: back ?? TODAY,
    onName,
    onMinutes,
    onCalories,
    onNote,
    onDate,
    onPick,
    onSave: () => void save(),
  };
}

export type AddActivityState = ReturnType<typeof useAddActivityState>;
