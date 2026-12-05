const mongoose = require('mongoose');
const { z } = require('zod');
const env = require('../config/env');
const Clip = require('../models/Clip');
const HttpError = require('../utils/httpError');
const { detect } = require('../services/detector');
const { emitToUser, plain } = require('../services/realtime');

const createSchema = z.object({
  title: z.string().trim().max(120).optional(),
  content: z
    .string()
    .refine((s) => s.trim().length > 0, 'Content is required')
    .refine((s) => Buffer.byteLength(s, 'utf8') <= env.MAX_CLIP_BYTES, `Content exceeds ${env.MAX_CLIP_BYTES} bytes`),
  contentType: z.enum(['code', 'link', 'note']).optional(), // optional hint; auto-detected if absent
  language: z.string().trim().max(30).optional(),
});

const updateSchema = z
  .object({
    title: z.string().trim().min(1).max(120).optional(),
    content: z
      .string()
      .refine((s) => s.trim().length > 0, 'Content is required')
      .refine((s) => Buffer.byteLength(s, 'utf8') <= env.MAX_CLIP_BYTES, `Content exceeds ${env.MAX_CLIP_BYTES} bytes`)
      .optional(),
    isPinned: z.boolean().optional(),
  })
  .refine((v) => v.title !== undefined || v.content !== undefined || v.isPinned !== undefined, 'Nothing to update');

const listSchema = z.object({
  type: z.enum(['code', 'link', 'note']).optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function assertValidId(id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, 'Invalid clip id');
}

async function listClips(req, res) {
  const { type, q, page, limit } = req.validatedQuery;
  const filter = { userId: req.user._id };
  if (type) filter.contentType = type;
  if (q) {
    // Per-user quota is small (default 50), so a case-insensitive substring match is fine
    // and behaves like the prototype's search. Revisit if quotas grow (Decision D9).
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ title: rx }, { content: rx }, { domain: rx }];
  }
  const [clips, total] = await Promise.all([
    Clip.find(filter).sort({ isPinned: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Clip.countDocuments(filter),
  ]);
  res.json({ clips, page, limit, total });
}

async function clipStats(req, res) {
  const rows = await Clip.aggregate([
    { $match: { userId: req.user._id } },
    { $group: { _id: '$contentType', count: { $sum: 1 } } },
  ]);
  const counts = { code: 0, link: 0, note: 0 };
  for (const r of rows) counts[r._id] = r.count;
  const total = counts.code + counts.link + counts.note;
  res.json({ total, ...counts, quota: env.CLIP_QUOTA });
}

async function createClip(req, res) {
  const used = await Clip.countDocuments({ userId: req.user._id });
  if (used >= env.CLIP_QUOTA) {
    throw new HttpError(403, `Clip limit reached (${env.CLIP_QUOTA}). Delete a clip to add more.`, 'QUOTA_EXCEEDED');
  }

  const { title, content, contentType, language } = req.body;
  const d = detect(content, { contentType, language });

  // Apply the user's auto-purge preference (null = keep forever).
  const prefs = req.user.autoPurgePrefs || {};
  const days = d.contentType === 'note' ? prefs.notesDays : d.contentType === 'code' ? prefs.codeDays : null;
  const expiresAt = days ? new Date(Date.now() + days * 86400000) : undefined;

  const clip = await Clip.create({
    userId: req.user._id,
    title: title || d.title,
    contentType: d.contentType,
    language: d.language,
    content,
    contentSize: Buffer.byteLength(content, 'utf8'),
    url: d.url,
    domain: d.domain,
    expiresAt,
  });
  emitToUser(req.app.get('io'), req.user._id, 'clip-added', { clip: plain(clip) });
  res.status(201).json({ clip });
}

// Edit title, content or pin state (Decision D19): editing never changes the clip's type or expiry.
// Content is re-processed for the clip's existing type: a link must stay a valid http(s) URL
// (url/domain refresh, stale scraped preview is cleared), code keeps its language, size is recomputed.
async function updateClip(req, res) {
  assertValidId(req.params.id);
  const clip = await Clip.findOne({ _id: req.params.id, userId: req.user._id });
  if (!clip) throw new HttpError(404, 'Clip not found');

  const { title, content, isPinned } = req.body;
  if (title !== undefined) clip.title = title;
  if (isPinned !== undefined) clip.isPinned = isPinned;

  if (content !== undefined && content !== clip.content) {
    const d = detect(content, { contentType: clip.contentType, language: clip.language }); // may throw 400 INVALID_URL
    clip.content = content;
    clip.contentSize = Buffer.byteLength(content, 'utf8');
    clip.language = d.language;
    if (clip.contentType === 'link') {
      if (d.url !== clip.url) {
        clip.image = undefined; // scraped preview belongs to the old URL (Phase 5)
        clip.description = undefined;
      }
      clip.url = d.url;
      clip.domain = d.domain;
    }
  }

  await clip.save();
  emitToUser(req.app.get('io'), req.user._id, 'clip-updated', { clip: plain(clip) });
  res.json({ clip });
}

async function deleteClip(req, res) {
  assertValidId(req.params.id);
  const clip = await Clip.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!clip) throw new HttpError(404, 'Clip not found');
  emitToUser(req.app.get('io'), req.user._id, 'clip-deleted', { id: String(clip._id) });
  res.json({ id: req.params.id, deleted: true });
}

module.exports = { listClips, clipStats, createClip, updateClip, deleteClip, createSchema, updateSchema, listSchema };
