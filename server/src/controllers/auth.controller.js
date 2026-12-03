const { z } = require('zod');
const User = require('../models/User');
const HttpError = require('../utils/httpError');
const { signToken } = require('../utils/token');

const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(80),
  email: z.string().trim().toLowerCase().email('Invalid email'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
});

// Role is never accepted from the client: everyone registers as Student.
// Admins are created with `npm run seed:admin`.
async function register(req, res) {
  const { name, email, password } = req.body;
  if (await User.exists({ email })) throw new HttpError(409, 'Email already registered', 'EMAIL_TAKEN');
  const user = await User.create({ name, email, password });
  res.status(201).json({ token: signToken(user), user });
}

async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');
  // Same message for unknown email and wrong password to avoid account enumeration.
  if (!user || !(await user.comparePassword(password))) {
    throw new HttpError(401, 'Invalid email or password', 'BAD_CREDENTIALS');
  }
  if (user.status === 'Suspended') throw new HttpError(403, 'Account suspended', 'SUSPENDED');

  user.lastActiveAt = new Date();
  await user.save();
  res.json({ token: signToken(user), user });
}

const me = (req, res) => res.json({ user: req.user });

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128),
});

// Used voluntarily from Settings, and forced after an admin reset (passwordResetRequired).
async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  // 400 (not 401) so the client does not mistake a typo for an expired session.
  if (!(await user.comparePassword(currentPassword))) {
    throw new HttpError(400, 'Current password is incorrect', 'BAD_CREDENTIALS');
  }
  if (currentPassword === newPassword) throw new HttpError(400, 'New password must be different');
  user.password = newPassword;
  user.passwordResetRequired = false;
  await user.save();
  res.json({ user });
}

const dayField = z.number().int().min(1).max(3650).nullable();
const preferencesSchema = z
  .object({ notesDays: dayField.optional(), codeDays: dayField.optional() })
  .refine((v) => v.notesDays !== undefined || v.codeDays !== undefined, 'Nothing to update');

// Auto-purge applies to clips created after the change; existing clips keep their expiry.
async function updatePreferences(req, res) {
  const user = await User.findById(req.user._id);
  if (req.body.notesDays !== undefined) user.autoPurgePrefs.notesDays = req.body.notesDays;
  if (req.body.codeDays !== undefined) user.autoPurgePrefs.codeDays = req.body.codeDays;
  await user.save();
  res.json({ user });
}

module.exports = {
  register, login, me, changePassword, updatePreferences,
  registerSchema, loginSchema, changePasswordSchema, preferencesSchema,
};
