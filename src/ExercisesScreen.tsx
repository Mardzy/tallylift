// The add/edit exercise form (legacy, replaced by #212). The list and the detail are in src/features/library.
import { useState } from 'react';
import { Button, Checkbox, Input, Select, Textarea } from '@fluentui/react-components';
import {
  EQUIPMENT,
  MECHANICS,
  MUSCLES,
  emptyForm,
  formFrom,
  validateExercise,
  type ExerciseForm,
} from '../lib/exercise-edit';
import type { WritableStore } from '../lib/store/fs-store';
import type { ExerciseDisplay } from '../lib/types';
import { showToast } from './toast';
import Page from './Page';
import { Loaded } from './Loaded';

const field = {
  display: 'block',
  margin: '0 0 14px',
  fontSize: 13,
  fontWeight: 600,
  textTransform: 'uppercase',
  letterSpacing: '.04em',
} as const;
const err = { color: 'crimson', fontSize: 14, margin: '4px 0 0', textTransform: 'none', fontWeight: 400 } as const;

function FormFields({
  initial,
  taken,
  submit,
  cancelHref,
  verb,
}: {
  initial: ExerciseForm;
  taken: Set<string>;
  submit: (e: ExerciseDisplay, form: ExerciseForm) => Promise<void>;
  cancelHref: string;
  verb: string;
}) {
  const [f, setF] = useState(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof ExerciseForm, string>>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof ExerciseForm) => (v: string) => setF(x => ({ ...x, [k]: v }));
  const select = (k: keyof ExerciseForm, label: string, values: readonly string[]) => (
    <label style={field}>
      {label}
      <Select
        aria-label={label}
        value={f[k]}
        onChange={(_, d) => set(k)(d.value)}
        size="large"
        style={{ width: '100%', minHeight: 48, marginTop: 4 }}
      >
        {values.map(v => (
          <option key={v}>{v}</option>
        ))}
      </Select>
    </label>
  );
  const onSave = async () => {
    const { errors: errs, value } = validateExercise(f, taken);
    setErrors(errs);
    setFailure(null);
    if (!value) return;
    setBusy(true);
    try {
      await submit(value, f);
    } catch (e) {
      setFailure(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={ev => (ev.preventDefault(), void onSave())} noValidate>
      <label style={field}>
        Name
        <Input
          aria-label="Name"
          aria-invalid={!!errors.name}
          value={f.name}
          onChange={(_, d) => set('name')(d.value)}
          size="large"
          style={{ width: '100%', minHeight: 48, marginTop: 4 }}
        />
        {errors.name && (
          <p role="alert" style={err}>
            {errors.name}
          </p>
        )}
      </label>
      {select('equipment', 'Equipment', EQUIPMENT)}
      {select('muscle', 'Muscle', MUSCLES)}
      {select('mechanic', 'Type', MECHANICS)}
      <label style={field}>
        Equipment line (grip, attachment)
        <Input
          aria-label="Equipment line"
          value={f.kit}
          onChange={(_, d) => set('kit')(d.value)}
          size="large"
          style={{ width: '100%', minHeight: 48, marginTop: 4 }}
        />
        {errors.kit && (
          <p role="alert" style={err}>
            {errors.kit}
          </p>
        )}
      </label>
      <div style={field}>
        <Checkbox
          label="Report each side separately (L/R)"
          checked={f.side === 'L/R'}
          onChange={(_, d) => set('side')(d.checked ? 'L/R' : '')}
          style={{ minHeight: 48 }}
        />
      </div>
      <label style={field}>
        Also called (comma separated)
        <Input
          aria-label="Aliases"
          value={f.aliases}
          onChange={(_, d) => set('aliases')(d.value)}
          size="large"
          style={{ width: '100%', minHeight: 48, marginTop: 4 }}
        />
        {errors.aliases && (
          <p role="alert" style={err}>
            {errors.aliases}
          </p>
        )}
      </label>
      <label style={field}>
        Description (optional, markdown)
        <Textarea
          aria-label="Description"
          value={f.description}
          onChange={(_, d) => set('description')(d.value)}
          resize="vertical"
          style={{ width: '100%', marginTop: 4 }}
          rows={3}
        />
      </label>
      <label style={field}>
        Form cues (one per line)
        <Textarea
          aria-label="Form cues"
          value={f.cues}
          onChange={(_, d) => set('cues')(d.value)}
          resize="vertical"
          style={{ width: '100%', marginTop: 4 }}
          rows={3}
        />
      </label>
      <label style={field}>
        Form links (one per line: Title | https://...)
        <Textarea
          aria-label="Form links"
          value={f.links}
          onChange={(_, d) => set('links')(d.value)}
          resize="vertical"
          style={{ width: '100%', marginTop: 4 }}
          rows={3}
        />
        {errors.links && (
          <p role="alert" style={err}>
            {errors.links}
          </p>
        )}
      </label>
      {failure && (
        <p role="alert" style={{ color: 'crimson' }}>
          Not saved: {failure}
        </p>
      )}
      <div style={{ display: 'flex', gap: 14 }}>
        <Button as="a" href={cancelHref} size="large" style={{ flex: 1, minHeight: 52 }}>
          Cancel
        </Button>
        <Button type="submit" appearance="primary" size="large" disabled={busy} style={{ flex: 2, minHeight: 52 }}>
          {busy ? 'Saving…' : verb}
        </Button>
      </div>
    </form>
  );
}

/** `id` null: a new exercise. */
export function ExerciseFormPage({
  store,
  revision,
  id,
  onChanged,
}: {
  store: WritableStore;
  revision: number;
  id: string | null;
  onChanged: () => void;
}) {
  return (
    <Page title={id ? 'Edit exercise' : 'Add exercise'}>
      <Loaded store={store} revision={revision}>
        {({ names }) => {
          const existing = id ? names[id] : undefined;
          if (id && !existing) return <p role="alert">No such exercise.</p>;
          const taken = new Set(
            Object.entries(names).flatMap(([k, v]) => (k === id ? [] : [k.toLowerCase(), v.name.toLowerCase()])),
          );
          return (
            <FormFields
              key={id ?? 'new'}
              initial={existing ? formFrom(existing) : emptyForm()}
              taken={taken}
              verb={id ? 'Save changes' : 'Add exercise'}
              cancelHref={id ? `#/exercises/${encodeURIComponent(id)}` : '#/exercises'}
              submit={async value => {
                const key = id ?? value.name;
                if (id && existing) {
                  // Renaming keeps the old name searchable as an alias; log names (ids) never change.
                  const old = existing.name;
                  const given = value.aliases ?? [];
                  const aliases = value.name !== old && !given.includes(old) ? [...given, old] : given;
                  const next = { ...existing, ...value, aliases };
                  delete next.description;
                  delete next.cues;
                  delete next.links;
                  await store.saveExercise(key, {
                    ...next,
                    ...(value.description ? { description: value.description } : {}),
                    ...(value.cues ? { cues: value.cues } : {}),
                    ...(value.links ? { links: value.links } : {}),
                  });
                } else await store.saveExercise(key, { ...value, custom: true });
                onChanged();
                location.hash = `#/exercises/${encodeURIComponent(key)}`;
                showToast(id ? `Saved ${value.name}` : `Added ${value.name}`);
              }}
            />
          );
        }}
      </Loaded>
    </Page>
  );
}
