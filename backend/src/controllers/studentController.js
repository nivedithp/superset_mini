const User = require('../models/User');
const Drive = require('../models/Drive');
const Application = require('../models/Application');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const logAction = require('../utils/audit');
const { evaluateEligibility } = require('../utils/eligibility');

exports.getProfile = asyncHandler(async (req, res) => res.json({ success: true, profile: req.user }));

/** Academic fields are locked; students may only maintain their resume link. */
exports.updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  user.profile.resumeUrl = req.body.resumeUrl;
  await user.save();
  res.json({ success: true, profile: user });
});

/** GET /api/student/drives -- active drives annotated with eligibility + application state */
exports.getDriveFeed = asyncHandler(async (req, res) => {
  const [drives, applications] = await Promise.all([
    Drive.find({ isActive: true }).sort({ deadline: 1 }).lean(),
    Application.find({ studentId: req.user._id }).select('driveId status').lean(),
  ]);
  const applied = new Map(applications.map((a) => [String(a.driveId), a.status]));
  const now = new Date();

  const feed = drives.map((d) => {
    const { eligible, reasons } = evaluateEligibility(req.user.profile, d);
    const isOpen = d.deadline >= now;
    const status = applied.get(String(d._id)) || null;
    return {
      ...d,
      isOpen,
      eligibility: {
        eligible,
        reasons,
        label: eligible ? 'Eligible' : `Not Eligible (Reason: ${reasons.join(', ')})`,
      },
      hasApplied: Boolean(status),
      applicationStatus: status,
      canApply: eligible && isOpen && !status,
    };
  });
  res.json({ success: true, drives: feed });
});

/** POST /api/student/drives/:driveId/apply -- eligibility is re-checked server-side */
exports.applyToDrive = asyncHandler(async (req, res) => {
  const drive = await Drive.findById(req.params.driveId);
  if (!drive || !drive.isActive) throw new ApiError(404, 'Drive not found or no longer active');
  if (drive.deadline < new Date()) throw new ApiError(400, 'The application deadline has passed');

  const { eligible, reasons } = evaluateEligibility(req.user.profile, drive);
  if (!eligible) throw new ApiError(403, `Not eligible: ${reasons.join(', ')}`, reasons.map((r) => ({ message: r })));

  let application;
  try {
    application = await Application.create({
      studentId: req.user._id,
      driveId: drive._id,
      statusHistory: [{ status: 'Applied', changedBy: req.user._id }],
    });
  } catch (err) {
    if (err.code === 11000) throw new ApiError(409, 'You have already applied to this drive');
    throw err;
  }
  await logAction('APPLICATION_SUBMITTED', req.user._id, { driveId: drive._id, applicationId: application._id });
  res.status(201).json({ success: true, message: `Applied to ${drive.companyName}`, application });
});

/** GET /api/student/applications -- data for the lifecycle tracker */
exports.getApplications = asyncHandler(async (req, res) => {
  const applications = await Application.find({ studentId: req.user._id })
    .sort({ appliedAt: -1 })
    .populate('driveId', 'companyName jobRole package location deadline')
    .lean();

  const PIPELINE = ['Applied', 'Shortlisted', 'OA', 'Interview', 'Offered'];
  const data = applications.map(({ driveId, ...a }) => ({
    ...a,
    drive: driveId,
    // Pre-computed so the UI can render the stepper without re-deriving rules
    tracker: {
      steps: PIPELINE,
      currentIndex: PIPELINE.indexOf(a.status === 'Rejected' ? lastReached(a) : a.status),
      rejected: a.status === 'Rejected',
    },
  }));
  res.json({ success: true, applications: data });
});

// For a rejected application, the furthest pipeline step it reached
function lastReached(app) {
  const reached = (app.statusHistory || []).map((h) => h.status).filter((s) => s !== 'Rejected');
  return reached.length ? reached[reached.length - 1] : 'Applied';
}
