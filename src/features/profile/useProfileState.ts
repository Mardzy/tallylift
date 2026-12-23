import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { formatDate } from '../../../lib/dates';
import { parseProfile, setProfile, type Profile } from '../../../lib/profile';
import type { WritableStore } from '../../../lib/store/fs-store';
import { dataKeys } from '../../data/hooks';
import { useSettings } from '../../shared/settings';
import { showToast } from '../../toast';
import { buildProfileView, type ProfileView } from './profileView';
import { strings } from './strings';

export interface LoadedProfile {
  athlete: string;
  profile: Profile;
}

/** Under `data`, so a completed sync, the window regaining focus and a legacy write all refetch it. */
export const profileKey = dataKeys.profile();

/** What the state hook needs from the app. */
export interface ProfileOptions {
  store: WritableStore;
}

export type EntryKind = 'weight' | 'measurement';

export interface ProfileState {
  /** `loading` until the file is read; `failed` carries the sentence to show. */
  status: 'loading' | 'ready' | 'failed';
  loadError: string | null;
  view: ProfileView | null;
  /** The entry the person is being asked to delete, or null. */
  pending: { kind: EntryKind; date: string } | null;
  /** A delete or an Undo that did not save, as a sentence. */
  failure: string | null;
  askDelete: (kind: EntryKind, date: string) => void;
  cancelDelete: () => void;
  confirmDelete: () => void;
  /** Left-handed mode: the title bar and rows read from the right. */
  mirrored: boolean;
}

type Entries = Pick<Profile, 'weights' | 'measurements'>;
const FIELD = { weight: 'weights', measurement: 'measurements' } as const satisfies Record<EntryKind, keyof Entries>;

/** The default athlete's profile.md, read again whenever something invalidates it. */
export function useProfileQuery(store: WritableStore) {
  return useQuery<LoadedProfile, Error>({
    queryKey: profileKey,
    queryFn: async () => {
      const who = await store.defaultAthlete();
      return { athlete: who, profile: parseProfile(await store.readProfileMd(who)) };
    },
  });
}

/** Loads the profile, and deletes a bodyweight or measurement entry with an Undo that puts it back. */
export function useProfileState({ store }: ProfileOptions): ProfileState {
  const client = useQueryClient();
  const { units, leftHanded } = useSettings();
  const query = useProfileQuery(store);
  const [pending, setPending] = React.useState<ProfileState['pending']>(null);
  const [failure, setFailure] = React.useState<string | null>(null);
  const athlete = query.data?.athlete;

  const reread = React.useCallback(() => client.invalidateQueries({ queryKey: profileKey }), [client]);

  const restore = React.useCallback(
    async (kind: EntryKind, entry: unknown) => {
      if (athlete === undefined) return;
      const field = FIELD[kind];
      try {
        await store.updateProfile(athlete, md => {
          const cur = parseProfile(md);
          return setProfile(md, { ...cur, [field]: [...cur[field], entry] } as Profile);
        });
        await reread();
      } catch (error) {
        setFailure(strings.undoFailed({ message: error instanceof Error ? error.message : String(error) }));
      }
    },
    [athlete, store, reread],
  );

  const confirmDelete = React.useCallback(async () => {
    if (!pending || athlete === undefined) return;
    const { kind, date } = pending;
    const field = FIELD[kind];
    setPending(null);
    setFailure(null);
    let gone: unknown;
    try {
      await store.updateProfile(athlete, md => {
        const cur = parseProfile(md);
        const list: { date: string }[] = cur[field];
        gone = list.find(e => e.date === date);
        return setProfile(md, { ...cur, [field]: list.filter(e => e.date !== date) } as Profile);
      });
      await reread();
    } catch (error) {
      setFailure(strings.deleteFailed({ message: error instanceof Error ? error.message : String(error) }));
      return;
    }
    if (gone === undefined) return;
    const label = formatDate(date);
    const text =
      kind === 'weight' ? strings.weight.deleted({ date: label }) : strings.measurements.deleted({ date: label });
    showToast(text, { label: strings.undo, run: () => restore(kind, gone) });
  }, [pending, athlete, store, reread, restore]);

  const view = React.useMemo(
    () => (query.data ? buildProfileView(query.data.profile, units) : null),
    [query.data, units],
  );

  return {
    status: query.isError ? 'failed' : query.data ? 'ready' : 'loading',
    loadError: query.error ? strings.loadFailed({ message: query.error.message }) : null,
    view,
    pending,
    failure,
    askDelete: (kind, date) => setPending({ kind, date }),
    cancelDelete: () => setPending(null),
    confirmDelete: () => void confirmDelete(),
    mirrored: leftHanded,
  };
}
