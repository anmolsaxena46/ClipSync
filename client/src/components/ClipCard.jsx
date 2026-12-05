import { useState } from 'react';
import { Code2, Link2, FileText, Trash2, Copy, Check, ExternalLink, AlertTriangle, Pin, Clock, Pencil } from 'lucide-react';
import { timeAgo, expiresIn, LANG_BADGES } from '../utils/format';

const TYPE_ICON = {
  code: <Code2 className="h-4 w-4 flex-shrink-0 text-emerald-500 dark:text-emerald-400" />,
  link: <Link2 className="h-4 w-4 flex-shrink-0 text-cyan-600 dark:text-cyan-400" />,
  note: <FileText className="h-4 w-4 flex-shrink-0 text-amber-500 dark:text-amber-400" />,
};

export default function ClipCard({ clip, copied, onCopy, onEdit, onDelete, onTogglePin }) {
  // If a preview image fails to load, show a styled placeholder instead of a broken image.
  const [imgFailed, setImgFailed] = useState(false);
  const badge = clip.contentType === 'code' ? (LANG_BADGES[clip.language] || 'CODE') : clip.contentType === 'link' ? 'WEB' : 'NOTE';
  const expiry = expiresIn(clip.expiresAt);

  return (
    <div className="card flex flex-col justify-between overflow-hidden shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 dark:hover:border-slate-700">
      <div className="divider flex items-center justify-between gap-2 border-b p-4">
        <div className="flex min-w-0 items-center gap-2">
          {TYPE_ICON[clip.contentType]}
          <h3 className="truncate text-sm font-semibold" title={clip.title}>{clip.title}</h3>
        </div>
        <div className="flex flex-shrink-0 items-center gap-1">
          <span className="muted mr-1 text-[11px]">{timeAgo(clip.createdAt)}</span>
          <button onClick={() => onTogglePin(clip)} title={clip.isPinned ? 'Unpin' : 'Pin to top'} aria-label={clip.isPinned ? 'Unpin clip' : 'Pin clip'}
            className={`rounded-lg p-1.5 transition-colors ${clip.isPinned ? 'bg-emerald-500/10 text-emerald-500' : 'muted hover:bg-emerald-500/10 hover:text-emerald-500'}`}>
            <Pin className={`h-3.5 w-3.5 ${clip.isPinned ? 'fill-current' : ''}`} />
          </button>
          <button onClick={() => onEdit(clip)} title="Edit title and content" aria-label="Edit clip"
            className="muted rounded-lg p-1.5 transition-colors hover:bg-emerald-500/10 hover:text-emerald-500">
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => onDelete(clip)} title="Delete snippet" aria-label="Delete clip"
            className="muted rounded-lg p-1.5 transition-colors hover:bg-rose-500/10 hover:text-rose-500">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="flex-1 p-4">
        {clip.contentType === 'code' && (
          <pre className="max-h-40 overflow-auto rounded-xl border border-slate-200 bg-slate-100 p-3 font-mono text-xs leading-relaxed text-slate-800 dark:border-slate-800/80 dark:bg-slate-950 dark:text-slate-300"><code>{clip.content}</code></pre>
        )}

        {clip.contentType === 'link' && (
          <div className="space-y-3">
            {clip.image && !imgFailed ? (
              <div className="relative h-28 w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800/60">
                <img src={clip.image} alt={clip.title} className="h-full w-full object-cover" onError={() => setImgFailed(true)} loading="lazy" referrerPolicy="no-referrer" />
              </div>
            ) : (
              <div className="flex h-24 w-full flex-col items-center justify-center rounded-xl border border-slate-200 bg-gradient-to-r from-slate-100 to-slate-200 p-3 text-center dark:border-slate-700/60 dark:from-slate-800 dark:to-slate-900">
                <span className="muted flex items-center gap-1 font-mono text-xs">🌐 {clip.domain}</span>
                <span className="muted mt-1 flex items-center gap-1 text-[10px]"><AlertTriangle className="h-3 w-3 text-amber-500" /> Preview unavailable</span>
              </div>
            )}
            <div>
              <a href={clip.url} target="_blank" rel="noreferrer noopener" className="flex items-center gap-1 font-mono text-xs text-cyan-600 hover:underline dark:text-cyan-400">
                {clip.domain} <ExternalLink className="h-3 w-3" />
              </a>
              {clip.description && <p className="muted mt-1 line-clamp-2 text-xs">{clip.description}</p>}
            </div>
          </div>
        )}

        {clip.contentType === 'note' && (
          <p className="max-h-40 overflow-auto whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-700 dark:text-slate-300">{clip.content}</p>
        )}
      </div>

      <div className="divider flex items-center justify-between border-t bg-slate-50 px-4 py-3 text-xs dark:bg-slate-950/40">
        <div className="flex items-center gap-2">
          <span className="rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">{badge}</span>
          {expiry && <span className="muted flex items-center gap-1 text-[10px]"><Clock className="h-3 w-3" />{expiry}</span>}
        </div>
        <button onClick={() => onCopy(clip)}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-all ${copied ? 'bg-emerald-500 text-slate-950' : 'bg-slate-200 text-slate-800 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'}`}>
          {copied ? <><Check className="h-3.5 w-3.5" /> Copied!</> : <><Copy className="h-3.5 w-3.5" /> Copy</>}
        </button>
      </div>
    </div>
  );
}
