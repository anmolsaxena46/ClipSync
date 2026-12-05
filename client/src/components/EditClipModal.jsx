import { useState } from 'react';
import { Pencil } from 'lucide-react';
import Modal from './Modal.jsx';
import { clipsApi } from '../api';
import { errMessage } from '../api/http';
import { useToast } from '../context/ToastContext.jsx';

const HINTS = {
  link: 'The content must stay a valid http(s) link.',
  code: 'The clip stays a code snippet; its language is kept.',
  note: 'The clip stays a plain note.',
};

// Edit title and content of a saved clip. The type (and any auto-purge expiry) never changes (Decision D19).
export default function EditClipModal({ clip, onClose, onSaved }) {
  const toast = useToast();
  const [title, setTitle] = useState(clip.title);
  const [content, setContent] = useState(clip.content);
  const [saving, setSaving] = useState(false);

  const titleChanged = title.trim() !== clip.title;
  const contentChanged = content !== clip.content;
  const canSave = !saving && title.trim() && content.trim() && (titleChanged || contentChanged);

  const submit = async (e) => {
    e.preventDefault();
    if (!canSave) return;
    setSaving(true);
    try {
      const body = {};
      if (titleChanged) body.title = title.trim();
      if (contentChanged) body.content = content;
      const { clip: updated } = await clipsApi.update(clip.id, body);
      toast.success('Clip updated');
      onSaved(updated);
    } catch (err) {
      toast.error(errMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Edit clip" icon={Pencil} onClose={onClose} maxWidth="max-w-2xl">
      <form onSubmit={submit} className="space-y-4 text-xs">
        <div>
          <label htmlFor="edit-title" className="mb-1 block font-semibold">Title</label>
          <input id="edit-title" className="input" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div>
          <label htmlFor="edit-content" className="mb-1 block font-semibold">Content</label>
          <textarea id="edit-content" rows={10} value={content} onChange={(e) => setContent(e.target.value)}
            className="w-full resize-y rounded-xl border border-slate-300 bg-slate-50 p-3 font-mono text-xs outline-none transition-all focus:border-emerald-600 dark:border-slate-800 dark:bg-slate-950/80 dark:text-slate-200 dark:focus:border-emerald-500" />
          <p className="muted mt-1 text-[11px]">{HINTS[clip.contentType]}</p>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost px-4 py-2" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary px-4 py-2 text-xs" disabled={!canSave}>{saving ? 'Saving…' : 'Save changes'}</button>
        </div>
      </form>
    </Modal>
  );
}
