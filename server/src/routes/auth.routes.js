const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const c = require('../controllers/auth.controller');

// Brute-force protection on credential endpoints.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts, please try again later.' },
});

router.post('/register', authLimiter, validate(c.registerSchema), asyncHandler(c.register));
router.post('/login', authLimiter, validate(c.loginSchema), asyncHandler(c.login));
router.get('/me', authenticate, c.me);
router.post('/change-password', authenticate, authLimiter, validate(c.changePasswordSchema), asyncHandler(c.changePassword));
router.patch('/me/preferences', authenticate, validate(c.preferencesSchema), asyncHandler(c.updatePreferences));

module.exports = router;
