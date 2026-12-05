import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Laptop } from 'lucide-react';
import ClipInput from '../components/ClipInput.jsx';
import FilterBar from '../components/FilterBar.jsx';
import ClipCard from '../components/ClipCard.jsx';
import EditClipModal from '../components/EditClipModal.jsx';
import { clipsApi } from '../api';
import { errMessage } from '../api/http';
import { useToast } from '../context/ToastContext.jsx';
import { useConfirm } from '../context/ConfirmContext.jsx';
import { copyText } from '../utils/clipboard';

const PAGE_SIZE = 12;

export default function Dashboard() {
  const toast = useToast();
  const confirm = useConfirm();
  const [params] = useSearchParams();
  const q = params.get('q') || '';

  const [type, setType] = useState('all');
  const [clips, setClips] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [editing, setEditing] = useState(null);
  const reqId = useRef(0); // ignore responses from outdated requests

  const loadStats = useCallback(() => clipsApi.stats().then(setStats).catch(() => {}), []);

  const load = useCallback(async (nextPage = 1) => {
    const id = ++reqId.current;
    setLoading(true);
    setError('');
    try {
      const data = await clipsApi.list({ type: type === 'all' ? undefined : type, q: q || undefined, page: nextPage, limit: PAGE_SIZE });
      if (id !== reqId.current) return;
      setClips((prev) => (nextPage === 1 ? data.clips : [...prev, ...data.clips]));
      setTotal(data.total);
      setPage(nextPage);
    } catch (err) {
      if (id === reqId.current) setError(errMessage(err, 'Could not load clips'));
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, [type, q]);

  // Reload when the filter changes; debounce typing in the search box.
  useEffect(() => {
    const t = setTimeout(() => load(1), q ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  useEffect(() => { loadStats(); }, [loadStats]);

  // Interim "sync": refresh when the tab regains focus. Replaced by Socket.io push in Phase 4.
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === 'visible') { load(1); loadStats(); } };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [load, loadStats]);

  // Settings dispatches this after auto-purge changes so expiry labels refresh. Phase 4 replaces it with socket events.
  useEffect(() => {
    const refresh = () => { load(1); loadStats(); };
    window.addEventListener('clipsync:clips-changed', refresh);
    return () => window.removeEventListener('clipsync:clips-changed', refresh);
  }, [load, loadStats]);

  const handleCreated = () => { load(1); loadStats(); };

  // Edits never change sort order (pinned, then createdAt), so replace the card in place.
  const handleSaved = (updated) => {
    setClips((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    setEditing(null);
  };

  const handleCopy = async (clip) => {
    const ok = await copyText(clip.contentType === 'link' ? clip.url : clip.content);
    if (!ok) return toast.error('Copy failed. Select the text and press Ctrl/Cmd+C.');
    setCopiedId(clip.id);
    setTimeout(() => setCopiedId((cur) => (cur === clip.id ? null : cur)), 2000);
  };

  const handleDelete = async (clip) => {
    const yes = await confirm({ title: 'Delete clip?', message: `"${clip.title}" will be permanently removed.`, confirmLabel: 'Delete', danger: true });
    if (!yes) return;
    try {
      await clipsApi.remove(clip.id);
      setClips((prev) => prev.filter((c) => c.id !== clip.id));
      setTotal((t) => Math.max(0, t - 1));
      loadStats();
      toast.success('Clip deleted');
    } catch (err) {
      toast.error(errMessage(err));
    }
  };

  const handleTogglePin = async (clip) => {
    try {
      await clipsApi.update(clip.id, { isPinned: !clip.isPinned });
      load(1); // pinned clips re-sort to the top, so reload page 1
    } catch (err) {
      toast.error(errMessage(err));
    }
  };

  const counts = stats ? { all: stats.total, code: stats.code, link: stats.link, note: stats.note } : null;
  const hasMore = clips.length < total;

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <ClipInput onCreated={handleCreated} />
      <FilterBar value={type} onChange={setType} counts={counts} />

      {error && (
        <div className="flex items-center justify-between rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-600 dark:text-rose-400">
          <span>{error}</span>
          <button className="btn-ghost" onClick={() => load(1)}>Retry</button>
        </div>
      )}

      {!error && !loading && clips.length === 0 && (
        <div className="card flex flex-col items-center gap-2 p-10 text-center">
          <Laptop className="h-8 w-8 text-emerald-500" />
          <p className="text-sm font-semibold">{q || type !== 'all' ? 'No clips match your filters' : 'Nothing saved yet'}</p>
          <p className="muted text-xs">{q || type !== 'all' ? 'Try a different search or tab.' : 'Paste some code, a link or a note above to get started.'}</p>
        </div>
      )}

      <section className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {clips.map((clip) => (
          <ClipCard key={clip.id} clip={clip} copied={copiedId === clip.id} onCopy={handleCopy} onEdit={setEditing} onDelete={handleDelete} onTogglePin={handleTogglePin} />
        ))}
        {loading && clips.length === 0 && Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="card h-56 animate-pulse" />
        ))}
      </section>

      {hasMore && (
        <div className="flex justify-center">
          <button className="btn-ghost px-5 py-2" disabled={loading} onClick={() => load(page + 1)}>{loading ? 'Loading…' : 'Load more'}</button>
        </div>
      )}

      {editing && <EditClipModal clip={editing} onClose={() => setEditing(null)} onSaved={handleSaved} />}
    </main>
  );
}
