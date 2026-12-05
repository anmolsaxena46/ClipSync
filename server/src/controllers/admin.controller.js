// Admin endpoints return COUNTS AND ACCOUNT METADATA ONLY. They never select clip
// `content`, `url`, `title`, etc. (privacy-preserving design; see state file D4).
const crypto = require('crypto');
const mongoose = require('mongoose');
const { z } = require('zod');
const env = require('../config/env');
const User = require('../models/User');
const Clip = require('../models/Clip');
const HttpError = require('../utils/httpError');
const { socketCount, disconnectUser } = require('../services/realtime');

const statusSchema = z.object({ status: z.enum(['Active', 'Suspended']) });

async function metrics(req, res) {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [dau, totalUsers, totalClips, typeRows, sizeRows] = await Promise.all([
    User.countDocuments({ lastActiveAt: { $gte: since } }),
    User.countDocuments(),
    Clip.countDocuments(),
    Clip.aggregate([{ $group: { _id: '$contentType', count: { $sum: 1 } } }]),
    Clip.aggregate([{ $group: { _id: null, bytes: { $sum: '$contentSize' } } }]),
  ]);
  const types = { code: 0, link: 0, note: 0 };
  for (const r of typeRows) types[r._id] = r.count;

  const io = req.app.get('io');
  res.json({
    dau,
    totalUsers,
    totalClips,
    types,
    storageBytes: sizeRows[0]?.bytes || 0,
    openSockets: socketCount(io),
    socketsEnabled: Boolean(io),
    quota: env.CLIP_QUOTA,
  });
}

async function listUsers(_req, res) {
  const [users, counts] = await Promise.all([
    User.find().sort({ createdAt: -1 }).limit(200),
    Clip.aggregate([{ $group: { _id: '$userId', count: { $sum: 1 } } }]),
  ]);
  const byUser = new Map(counts.map((c) => [String(c._id), c.count]));
  res.json({
    quota: env.CLIP_QUOTA,
    users: users.map((u) => ({ ...u.toJSON(), clipsCount: byUser.get(String(u._id)) || 0 })),
  });
}

async function loadTarget(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'Invalid user id');
  if (req.params.id === String(req.user._id)) throw new HttpError(400, 'You cannot perform this action on your own account');
  const target = await User.findById(req.params.id);
  if (!target) throw new HttpError(404, 'User not found');
  if (target.role === 'Admin') throw new HttpError(403, 'Admin accounts cannot be managed here');
  return target;
}

async function setStatus(req, res) {
  const target = await loadTarget(req);
  target.status = req.body.status;
  await target.save();
  if (target.status === 'Suspended') disconnectUser(req.app.get('io'), target._id); // end open real-time sessions now
  res.json({ user: target });
}

// Sets a random temporary password, shown to the admin exactly once, and forces a change on next login.
async function resetPassword(req, res) {
  const target = await loadTarget(req);
  const temporaryPassword = crypto.randomBytes(9).toString('base64url'); // 12 chars
  target.password = temporaryPassword;
  target.passwordResetRequired = true;
  await target.save();
  res.json({ user: target, temporaryPassword });
}

module.exports = { metrics, listUsers, setStatus, resetPassword, statusSchema };
