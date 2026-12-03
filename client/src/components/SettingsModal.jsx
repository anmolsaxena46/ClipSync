import { useState } from 'react';
import { Settings, Smartphone } from 'lucide-react';
import Modal from './Modal.jsx';
import ChangePasswordForm from './ChangePasswordForm.jsx';
import { authApi } from '../api';
import { errMessage } from '../api/http';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { describeDevice } from '../utils/format';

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

export default function SettingsModal({ onClose }) {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [prefs, setPrefs] = useState({
    notesDays: user.autoPurgePrefs?.notesDays ?? null,
    codeDays: user.autoPurgePrefs?.codeDays ?? null,
  });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const d = await authApi.updatePreferences(prefs);
      setUser(d.user);
      toast.success('Preferences saved');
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
          <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">Auto-purge for new clips</h4>
          <PurgeSelect label="Plain notes" value={prefs.notesDays} options={NOTE_OPTIONS} onChange={(v) => setPrefs({ ...prefs, notesDays: v })} />
          <PurgeSelect label="Code snippets" value={prefs.codeDays} options={CODE_OPTIONS} onChange={(v) => setPrefs({ ...prefs, codeDays: v })} />
          <p className="muted text-[11px]">Applies to clips you save from now on. Links and existing clips are not changed.</p>
        </section>

        <section>
          <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Connected devices</h4>
          <div className="divider flex items-center justify-between rounded-xl border bg-slate-50 p-3 dark:bg-slate-950/50">
            <div className="flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-emerald-500" />
              <div>
                <p className="font-medium">{describeDevice()} (this device)</p>
                <p className="muted text-[10px]">Active now</p>
              </div>
            </div>
            <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] text-emerald-600 dark:text-emerald-400">Current</span>
          </div>
          <p className="muted mt-2 text-[11px]">The full device list appears once real-time sync is added.</p>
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
