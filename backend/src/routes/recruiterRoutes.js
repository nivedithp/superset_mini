const router = require('express').Router();
const c = require('../controllers/recruiterController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const v = require('../validators');

router.use(protect, authorize('recruiter'));

router.get('/drives', c.listDrives);
router.get('/drives/:driveId/applicants', v.mongoIdParam('driveId'), validate, c.getApplicants);
router.patch('/drives/:driveId/applications/bulk-status', v.bulkStatusUpdate, validate, c.bulkUpdateStatus);
router.patch('/applications/:id/status', v.statusUpdate, validate, c.updateStatus);

module.exports = router;
