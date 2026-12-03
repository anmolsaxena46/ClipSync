const router = require('express').Router();
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const c = require('../controllers/clips.controller');

router.use(authenticate);

router.get('/', validate(c.listSchema, 'query'), asyncHandler(c.listClips));
router.get('/stats', asyncHandler(c.clipStats)); // must stay above '/:id'
router.post('/', validate(c.createSchema), asyncHandler(c.createClip));
router.patch('/:id', validate(c.updateSchema), asyncHandler(c.updateClip));
router.delete('/:id', asyncHandler(c.deleteClip));

module.exports = router;
