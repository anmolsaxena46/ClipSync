const User = require('../models/User');
const HttpError = require('../utils/httpError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyToken } = require('../utils/token');

const TOUCH_INTERVAL_MS = 5 * 60 * 1000;

// Verifies the Bearer token, then loads the user from the DB so that role changes and
// suspensions take effect immediately instead of waiting for the token to expire.
const authenticate = asyncHandler(async (req, _res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Authentication required');

  const payload = verifyToken(token);
  const user = await User.findById(payload.sub);
  if (!user) throw new HttpError(401, 'Account no longer exists');
  if (user.status === 'Suspended') throw new HttpError(403, 'Account suspended', 'SUSPENDED');

  // Throttled activity stamp (feeds the daily-active-users metric later).
  if (Date.now() - new Date(user.lastActiveAt).getTime() > TOUCH_INTERVAL_MS) {
    User.updateOne({ _id: user._id }, { lastActiveAt: new Date() }).catch(() => {});
  }

  req.user = user;
  next();
});

const requireAdmin = (req, _res, next) => {
  if (!req.user || req.user.role !== 'Admin') {
    return next(new HttpError(403, 'Admin access required', 'FORBIDDEN'));
  }
  next();
};

module.exports = { authenticate, requireAdmin };
