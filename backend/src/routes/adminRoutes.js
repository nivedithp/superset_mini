const router = require('express').Router();
const c = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const validate = require('../middleware/validate');
const v = require('../validators');

router.use(protect, authorize('admin'));

router.post('/students/upload', upload.single('file'), c.uploadStudents);
router.route('/students').get(c.listStudents).post(c.createStudent);

router.route('/recruiters').get(c.listRecruiters).post(v.recruiter, validate, c.createRecruiter);

router.route('/drives').get(c.listDrives).post(v.drive(false), validate, c.createDrive);
router.put('/drives/:id', v.mongoIdParam('id'), v.drive(true), validate, c.updateDrive);

router.get('/analytics', c.getAnalytics);
router.get('/audit-logs', c.listAuditLogs);

module.exports = router;
