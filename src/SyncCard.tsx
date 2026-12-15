// Settings card for GitHub sync: what's waiting, when it last synced, conflicts to settle, sync now, disconnect.
import { useEffect, useState } from 'react';
import type { SavedCopy } from '../lib/store/synced-fs';
import { Button } from '@fluentui/react-components';
import { formatDate } from '../lib/dates';
import { getConfig, useSync } from './data/github-sync';
import ConfirmDialog from './ConfirmDialog';
import { useCards } from './Page';

const when = (iso: string) =>
  `${formatDate(iso.slice(0, 10))}, ${new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
const short = (path: string) => path.replace(/^athletes\/[^/]+\//, '');

export default function SyncCard({ onChanged, onDisconnect }: { onChanged: () => void; onDisconnect: () => void }) {
  const c = useCards();
  const sync = useSync();
  const config = getConfig();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [copies, setCopies] = useState<SavedCopy[]>([]);
  useEffect(() => {
    let on = true;
    void sync?.fs.copies().then(c => on && setCopies(c));
    return () => void (on = false);
  }, [sync?.fs, sync?.state]);
  if (!sync || !config) return null;
  const { state, fs } = sync;
  const pending = Object.keys(state.pending);
  const conflicts = Object.keys(state.conflicts);
  const now = async () => {
    setBusy(true);
    const r = await fs.sync();
    setBusy(false);
    if (r.ok && r.pulled) onChanged();
  };
  const keep = async (path: string, side: 'mine' | 'theirs') => {
    await fs.resolve(path, side);
    onChanged();
    if (side === 'mine') void now();
  };
  return (
    <section className={c.card} aria-label="GitHub sync">
      <strong>GitHub sync</strong>
      <div style={{ wordBreak: 'break-all', fontSize: 14, margin: '4px 0 6px' }}>
        {config.owner}/{config.repo} · {config.branch}
      </div>
      <p role="status" style={{ margin: '0 0 10px', fontSize: 14 }}>
        {conflicts.length
          ? `${conflicts.length} file${conflicts.length === 1 ? ' needs' : 's need'} you to pick a copy. `
          : ''}
        {pending.length
          ? `${pending.length} change${pending.length === 1 ? '' : 's'} waiting to sync. `
          : conflicts.length
            ? ''
            : 'Everything is synced. '}
        {state.lastSync ? `Last synced ${when(state.lastSync)}.` : 'Not synced yet.'}
        {state.lastError && <span style={{ display: 'block', marginTop: 4 }}>{state.lastError}</span>}
      </p>
      {conflicts.map(path => (
        <div
          key={path}
          role="alert"
          style={{
            borderLeft: '4px solid var(--colorBrandBackground, #d7262d)',
            padding: '6px 10px',
            margin: '0 0 10px',
          }}
        >
          <div style={{ fontWeight: 600 }}>{short(path)} wasn't synced</div>
          <small style={{ display: 'block', margin: '2px 0 8px' }}>
            {state.reasons[path] ?? 'Changed on GitHub and here, on the same lines.'} Pick which copy to use. If you
            keep GitHub's, this device's copy is set aside below so you can put it back.
          </small>
          <div style={{ display: 'flex', gap: 8 }}>
            <Button size="large" style={{ flex: 1, minHeight: 48 }} onClick={() => void keep(path, 'mine')}>
              Keep mine
            </Button>
            <Button size="large" style={{ flex: 1, minHeight: 48 }} onClick={() => void keep(path, 'theirs')}>
              Keep GitHub's
            </Button>
          </div>
        </div>
      ))}
      {copies.length > 0 && (
        <div aria-label="Set-aside copies" style={{ margin: '0 0 10px' }}>
          <div style={{ fontWeight: 600 }}>Set-aside copies</div>
          <small style={{ display: 'block', margin: '2px 0 6px' }}>
            This device's versions you replaced with GitHub's. Only on this device.
          </small>
          {copies.map(cp => (
            <div
              key={cp.file}
              style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '0 0 6px', flexWrap: 'wrap' }}
            >
              <span style={{ flex: '1 1 100%', fontSize: 14 }}>
                {short(cp.path)}, set aside {when(cp.at)}
              </span>
              <Button
                size="large"
                style={{ flex: 1, minHeight: 48 }}
                onClick={() => void fs.restoreCopy(cp.file).then(onChanged)}
              >
                Put back
              </Button>
              <Button size="large" style={{ flex: 1, minHeight: 48 }} onClick={() => void fs.deleteCopy(cp.file)}>
                Delete
              </Button>
            </div>
          ))}
        </div>
      )}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <Button appearance="primary" size="large" disabled={busy} style={{ minHeight: 48 }} onClick={() => void now()}>
          {busy ? 'Syncing…' : 'Sync now'}
        </Button>
        <Button size="large" style={{ minHeight: 48 }} onClick={() => setConfirm(true)}>
          Disconnect
        </Button>
      </div>
      {confirm && (
        <ConfirmDialog
          title="Disconnect GitHub?"
          text={
            pending.length
              ? `${pending.length} change${pending.length === 1 ? " hasn't" : "s haven't"} synced yet. They stay on this device and sync when you connect this repository again. The token is removed.`
              : 'The token is removed from this device. Your data on GitHub is not changed.'
          }
          confirm="Disconnect"
          danger
          onCancel={() => setConfirm(false)}
          onConfirm={() => (setConfirm(false), onDisconnect())}
        />
      )}
    </section>
  );
}
