import { useState } from 'react';
import { Settings, Smartphone, Laptop } from 'lucide-react';
import Modal from './Modal.jsx';
import ChangePasswordForm from './ChangePasswordForm.jsx';
import { authApi } from '../api';
import { errMessage } from '../api/http';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useConfirm } from '../context/ConfirmContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { describeDevice, timeAgo } from '../utils/format';

const NOTE_OPTIONS = [[null, 'Keep forever'], [7, 'After 7 days'], [30, 'After 30 days'], [90, 'After 90 days']];
const CODE_OPTIONS = [[null, 'Keep forever'], [30, 'After 30 days'], [90, 'After 90 days'], [365, 'After 1 year']];

function PurgeSelect({ label, value, options, onChange }) {
  return (
    <div>
      <label className="mb-1 block text-xs font-semibold">{label}</label>
      <select className="select w-full" value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}>
        {options.map(([v, text]) => <option key={String(v)} value={v ?? ''}>{text}</option>)}
      </select>
    </div>
  );
}

function DeviceRow({ icon: Icon, title, subtitle, current }) {
  return (
    <div className="divider flex items-center justify-between rounded-xl border bg-slate-50 p-3 dark:bg-slate-950/50">
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 text-emerald-500" />
        <div>
          <p className="font-medium">{title}{current && title.indexOf('(this device)') === -1 ? ' (this device)' : ''}</p>
          <p className="muted text-[10px]">{subtitle}</p>
        </div>
      </div>
      {current && <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] text-emerald-600 dark:text-emerald-400">Current</span>}
    </div>
  );
}

export default function SettingsModal({ onClose }) {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const { devices, deviceId, status } = useSocket();
  const [prefs, setPrefs] = useState({
    notesDays: user.autoPurgePrefs?.notesDays ?? null,
    codeDays: user.autoPurgePrefs?.codeDays ?? null,
  });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    // Warn before a change that will schedule deletion of clips that already exist.
    const before = { notesDays: user.autoPurgePrefs?.notesDays ?? null, codeDays: user.autoPurgePrefs?.codeDays ?? null };
    const schedules = (prefs.notesDays && prefs.notesDays !== before.notesDays) || (prefs.codeDays && prefs.codeDays !== before.codeDays);
    if (schedules) {
      const yes = await confirm({
        title: 'Apply to existing clips?',
        message: 'This also applies to the clips you already have of that type. They will be deleted automatically after the chosen time, counted from now.',
        confirmLabel: 'Save and apply',
        danger: true,
      });
      if (!yes) return;
    }
    setSaving(true);
    try {
      const d = await authApi.updatePreferences(prefs);
      setUser(d.user);
      const n = (d.updated?.notes || 0) + (d.updated?.code || 0);
      toast.success(n ? `Preferences saved. ${n} existing clip${n === 1 ? '' : 's'} updated.` : 'Preferences saved');
      if (status !== 'connected') window.dispatchEvent(new Event('clipsync:clips-changed')); // live sync refreshes it otherwise
      onClose();
    } catch (err) {
      toast.error(errMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Account & Device Settings" icon={Settings} onClose={onClose}>
      <div className="space-y-5 text-xs">
        <section className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">Auto-purge</h4>
          <PurgeSelect label="Plain notes" value={prefs.notesDays} options={NOTE_OPTIONS} onChange={(v) => setPrefs({ ...prefs, notesDays: v })} />
          <PurgeSelect label="Code snippets" value={prefs.codeDays} options={CODE_OPTIONS} onChange={(v) => setPrefs({ ...prefs, codeDays: v })} />
          <p className="muted text-[11px]">Applies to your existing and future clips of that type, counted from the moment you save. Links are never auto-purged.</p>
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">Connected devices</h4>
            <span className="muted text-[10px]">{status === 'connected' ? 'Live' : status === 'idle' ? '' : 'Reconnecting…'}</span>
          </div>
          <div className="space-y-2">
            {devices.length === 0 && (
              <DeviceRow icon={Laptop} title={`${describeDevice()} (this device)`} subtitle={status === 'connected' ? 'Active now' : 'Waiting for the live connection'} current />
            )}
            {devices.map((d) => (
              <DeviceRow
                key={d.deviceId}
                icon={/Android|iOS/.test(d.label) ? Smartphone : Laptop}
                title={d.label}
                subtitle={`Connected ${timeAgo(d.connectedAt).toLowerCase()}${d.tabs > 1 ? ` · ${d.tabs} tabs` : ''}`}
                current={d.deviceId === deviceId}
              />
            ))}
          </div>
          <p className="muted mt-2 text-[11px]">Updates live when you sign in or out on another browser.</p>
        </section>

        <div className="flex justify-end">
          <button onClick={save} disabled={saving} className="btn-primary px-4 py-2 text-xs">{saving ? 'Saving…' : 'Save Preferences'}</button>
        </div>

        <section className="divider border-t pt-4">
          <h4 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">Change password</h4>
          <ChangePasswordForm />
        </section>
      </div>
    </Modal>
  );
}
