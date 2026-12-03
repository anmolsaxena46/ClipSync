import { useState } from 'react';
import { authApi, } from '../api';
import { errMessage } from '../api/http';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function ChangePasswordForm({ onDone, submitLabel = 'Update Password', forced = false }) {
  const { setUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const d = await authApi.changePassword(form);
      setUser(d.user);
      setForm({ currentPassword: '', newPassword: '' });
      toast.success('Password updated');
      onDone?.();
    } catch (err) {
      setError(errMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3 text-xs">
      {forced && <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-amber-600 dark:text-amber-400">An administrator reset your password. Enter the temporary password you were given, then choose a new one.</p>}
      <input type="password" autoComplete="current-password" required placeholder={forced ? 'Temporary password' : 'Current password'}
        value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} className="input" />
      <input type="password" autoComplete="new-password" required minLength={8} placeholder="New password (min 8 characters)"
        value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} className="input" />
      {error && <p className="text-rose-500 dark:text-rose-400" role="alert">{error}</p>}
      <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? 'Saving…' : submitLabel}</button>
    </form>
  );
}
