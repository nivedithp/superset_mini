const router = require('express').Router();
const c = require('../controllers/studentController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const v = require('../validators');

router.use(protect, authorize('student'));

router.route('/profile').get(c.getProfile).patch(v.profileUpdate, validate, c.updateProfile);
router.get('/drives', c.getDriveFeed);
router.post('/drives/:driveId/apply', v.mongoIdParam('driveId'), validate, c.applyToDrive);
router.get('/applications', c.getApplications);

module.exports = router;
