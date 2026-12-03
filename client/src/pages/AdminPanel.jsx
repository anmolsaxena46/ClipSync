import { useCallback, useEffect, useState } from 'react';
import { Shield, Users, Activity, Server, HardDrive, BarChart3, Lock, RefreshCw, KeyRound, Copy, Check } from 'lucide-react';
import { adminApi } from '../api';
import { errMessage } from '../api/http';
import Modal from '../components/Modal.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useConfirm } from '../context/ConfirmContext.jsx';
import { copyText } from '../utils/clipboard';
import { formatBytes } from '../utils/format';

function Metric({ label, icon: Icon, tint, value, hint }) {
  return (
    <div className="card p-5">
      <div className="muted flex items-center justify-between text-xs"><span>{label}</span><Icon className={`h-4 w-4 ${tint}`} /></div>
      <p className="mt-2 text-2xl font-bold">{value} <span className="muted text-xs font-normal">{hint}</span></p>
    </div>
  );
}

function Bar({ label, count, total, color }) {
  const pct = total ? Math.round((count / total) * 100) : 0;
  return (
    <div>
      <div className="muted mb-1 flex justify-between"><span>{label}</span><span className="font-semibold text-slate-800 dark:text-slate-200">{pct}% ({count} pastes)</span></div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"><div className={`h-2 rounded-full ${color}`} style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

export default function AdminPanel() {
  const toast = useToast();
  const confirm = useConfirm();
  const [metrics, setMetrics] = useState(null);
  const [users, setUsers] = useState([]);
  const [quota, setQuota] = useState(50);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [tempPw, setTempPw] = useState(null); // { email, password }
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [m, u] = await Promise.all([adminApi.metrics(), adminApi.users()]);
      setMetrics(m);
      setUsers(u.users);
      setQuota(u.quota);
    } catch (err) {
      setError(errMessage(err, 'Could not load admin data'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggleStatus = async (u) => {
    const next = u.status === 'Active' ? 'Suspended' : 'Active';
    const yes = await confirm({
      title: `${next === 'Suspended' ? 'Suspend' : 'Reactivate'} account?`,
      message: next === 'Suspended' ? `${u.email} will be signed out and blocked from using ClipSync.` : `${u.email} will be able to sign in again.`,
      confirmLabel: next === 'Suspended' ? 'Suspend' : 'Reactivate',
      danger: next === 'Suspended',
    });
    if (!yes) return;
    try {
      const { user } = await adminApi.setStatus(u.id, next);
      setUsers((list) => list.map((x) => (x.id === u.id ? { ...x, status: user.status } : x)));
      toast.success(`${u.email} is now ${next}`);
    } catch (err) {
      toast.error(errMessage(err));
    }
  };

  const resetPassword = async (u) => {
    const yes = await confirm({ title: 'Reset password?', message: `A temporary password will be generated for ${u.email}. They must change it on next sign-in.`, confirmLabel: 'Reset Password' });
    if (!yes) return;
    try {
      const { temporaryPassword } = await adminApi.resetPassword(u.id);
      setTempPw({ email: u.email, password: temporaryPassword });
      setCopied(false);
      setUsers((list) => list.map((x) => (x.id === u.id ? { ...x, passwordResetRequired: true } : x)));
    } catch (err) {
      toast.error(errMessage(err));
    }
  };

  const typeTotal = metrics ? metrics.types.code + metrics.types.link + metrics.types.note : 0;

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-indigo-500/20 bg-indigo-500/10 p-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-indigo-600 dark:text-indigo-400"><Shield className="h-4 w-4" /> Privacy-First Admin Dashboard</div>
          <p className="muted mt-1 text-xs">Shows system health and aggregate counts without ever reading individual users' clipboard content.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${error ? 'border-rose-500/30 bg-rose-500/20 text-rose-500' : 'border-emerald-500/30 bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'}`}>
            <span className={`h-2 w-2 rounded-full ${error ? 'bg-rose-500' : 'animate-pulse bg-emerald-500'}`} /> {error ? 'API unreachable' : 'API connected'}
          </span>
          <button className="btn-ghost" onClick={load} disabled={loading}><RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh</button>
        </div>
      </div>

      {error && <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-600 dark:text-rose-400">{error}</div>}

      {metrics && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Metric label="Active Users (DAU)" icon={Users} tint="text-indigo-500" value={metrics.dau} hint={`last 24 h · ${metrics.totalUsers} total`} />
            <Metric label="Live WebSockets" icon={Activity} tint="text-emerald-500" value={metrics.openSockets} hint={metrics.socketsEnabled ? 'open sessions' : 'real-time not enabled yet'} />
            <Metric label="Total Stored Pastes" icon={Server} tint="text-cyan-500" value={metrics.totalClips.toLocaleString()} hint={`across ${metrics.totalUsers} accounts`} />
            <Metric label="Clip Storage Used" icon={HardDrive} tint="text-amber-500" value={formatBytes(metrics.storageBytes)} hint="of clip content" />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="card p-5">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-bold"><BarChart3 className="h-4 w-4 text-indigo-500" /> Content Type Distribution (Aggregated)</h3>
              <div className="space-y-3 text-xs">
                <Bar label="Code Snippets" count={metrics.types.code} total={typeTotal} color="bg-emerald-500" />
                <Bar label="Web Links & Resources" count={metrics.types.link} total={typeTotal} color="bg-cyan-500" />
                <Bar label="Text Notes & Others" count={metrics.types.note} total={typeTotal} color="bg-amber-500" />
              </div>
            </div>
            <div className="card p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold"><Lock className="h-4 w-4 text-emerald-500" /> Admin-Blind Privacy Design</h3>
              <ul className="muted list-disc space-y-1.5 pl-4 text-xs leading-relaxed">
                <li>Admin endpoints return counts and account metadata only.</li>
                <li>Clip text, code and URLs are never selected by any admin query.</li>
                <li>Expired clips are removed automatically by a MongoDB TTL index.</li>
              </ul>
            </div>
          </div>
        </>
      )}

      <div className="card overflow-hidden">
        <div className="divider flex items-center justify-between border-b p-4">
          <h3 className="flex items-center gap-2 text-sm font-bold"><Users className="h-4 w-4 text-emerald-500" /> Account Management</h3>
          <span className="muted text-xs">{users.length} Registered Accounts</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="divider muted border-b bg-slate-50 dark:bg-slate-950/60">
              <tr>{['User', 'Role', 'Joined', 'Total Pastes', 'Status', 'Actions'].map((h, i) => <th key={h} className={`p-3 font-semibold ${i === 5 ? 'text-right' : ''}`}>{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/40">
              {users.map((u) => {
                const isAdminRow = u.role === 'Admin';
                return (
                  <tr key={u.id} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/30">
                    <td className="p-3"><p className="font-medium">{u.name}</p><p className="muted text-[10px]">{u.email}</p></td>
                    <td className="muted p-3">{u.role}</td>
                    <td className="muted p-3">{new Date(u.createdAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</td>
                    <td className="p-3 font-mono font-semibold text-emerald-600 dark:text-emerald-400">{u.clipsCount} / {quota}</td>
                    <td className="p-3">
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${u.status === 'Active' ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'border-rose-500/20 bg-rose-500/10 text-rose-500'}`}>{u.status}</span>
                      {u.passwordResetRequired && <span className="ml-1 rounded-full border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400">Reset pending</span>}
                    </td>
                    <td className="p-3 text-right">
                      {isAdminRow ? <span className="muted text-[10px]">Protected</span> : (
                        <div className="flex justify-end gap-2">
                          <button className="btn-ghost" onClick={() => resetPassword(u)}>Reset Pass</button>
                          <button className="btn-danger" onClick={() => toggleStatus(u)}>{u.status === 'Active' ? 'Suspend' : 'Reactivate'}</button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!loading && users.length === 0 && <tr><td colSpan={6} className="muted p-6 text-center">No accounts yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {tempPw && (
        <Modal title="Temporary password" icon={KeyRound} onClose={() => setTempPw(null)}>
          <div className="space-y-3 text-xs">
            <p className="muted">Share this with <span className="font-semibold text-slate-800 dark:text-slate-200">{tempPw.email}</span> through a private channel. It is shown only once.</p>
            <div className="divider flex items-center justify-between gap-2 rounded-xl border bg-slate-50 p-3 font-mono text-sm dark:bg-slate-950/50">
              <span className="select-all break-all">{tempPw.password}</span>
              <button className="btn-ghost" onClick={async () => { setCopied(await copyText(tempPw.password)); }}>{copied ? <><Check className="h-3.5 w-3.5" /> Copied</> : <><Copy className="h-3.5 w-3.5" /> Copy</>}</button>
            </div>
            <div className="flex justify-end"><button className="btn-primary px-4 py-2 text-xs" onClick={() => setTempPw(null)}>Done</button></div>
          </div>
        </Modal>
      )}
    </main>
  );
}
