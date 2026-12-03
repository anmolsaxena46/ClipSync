const router = require('express').Router();
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate, requireAdmin } = require('../middleware/auth');
const c = require('../controllers/admin.controller');

// Role is checked on the server for every request; hiding the UI is not security.
router.use(authenticate, requireAdmin);

router.get('/metrics', asyncHandler(c.metrics));
router.get('/users', asyncHandler(c.listUsers));
router.patch('/users/:id/status', validate(c.statusSchema), asyncHandler(c.setStatus));
router.post('/users/:id/reset-password', asyncHandler(c.resetPassword));

module.exports = router;
