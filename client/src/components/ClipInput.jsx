import { useState } from 'react';
import { Plus, Sparkles } from 'lucide-react';
import { clipsApi } from '../api';
import { errMessage } from '../api/http';
import { useToast } from '../context/ToastContext.jsx';

const LANGS = ['JavaScript', 'Python', 'SQL', 'HTML'];

export default function ClipInput({ onCreated }) {
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [type, setType] = useState('auto'); // auto = let the server categorize
  const [language, setLanguage] = useState('auto');
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!content.trim() || saving) return;
    setSaving(true);
    try {
      const body = { content };
      if (title.trim()) body.title = title.trim();
      if (type !== 'auto') body.contentType = type;
      if (type === 'code' && language !== 'auto') body.language = language;
      const { clip } = await clipsApi.create(body);
      const label = clip.contentType === 'code' ? `${clip.language} snippet` : clip.contentType === 'link' ? 'link' : 'note';
      toast.success(`Saved as ${label}`);
      setTitle('');
      setContent('');
      onCreated(clip);
    } catch (err) {
      toast.error(errMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="card p-5 shadow-xl">
      <form onSubmit={submit} className="space-y-4">
        <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
          <input type="text" placeholder="Snippet Title (Optional)..." maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} className="input flex-1" />
          <div className="flex items-center gap-2">
            <select value={type} onChange={(e) => setType(e.target.value)} className="select cursor-pointer" aria-label="Clip type">
              <option value="auto">Auto-detect</option>
              <option value="code">Code Snippet</option>
              <option value="link">Web Link</option>
              <option value="note">Text Note</option>
            </select>
            {type === 'code' && (
              <select value={language} onChange={(e) => setLanguage(e.target.value)} className="select cursor-pointer" aria-label="Language">
                <option value="auto">Auto</option>
                {LANGS.map((l) => <option key={l} value={l}>{l === 'JavaScript' ? 'JS' : l}</option>)}
              </select>
            )}
          </div>
        </div>

        <textarea rows={3} placeholder="Paste code snippet, URL, or plain text here..." value={content} onChange={(e) => setContent(e.target.value)}
          className="w-full resize-y rounded-xl border border-slate-300 bg-slate-50 p-4 font-mono text-sm outline-none transition-all focus:border-emerald-600 dark:border-slate-800 dark:bg-slate-950/80 dark:text-slate-200 dark:focus:border-emerald-500" />

        <div className="flex items-center justify-between pt-1">
          <span className="muted flex items-center gap-1 text-xs"><Sparkles className="h-3.5 w-3.5 text-emerald-500" /> {type === 'auto' ? 'Auto-categorization enabled' : 'Manual type selected'}</span>
          <button type="submit" disabled={saving || !content.trim()} className="btn-primary"><Plus className="h-4 w-4" /> {saving ? 'Saving…' : 'Save Snippet'}</button>
        </div>
      </form>
    </section>
  );
}
