const Drive = require('../models/Drive');
const Application = require('../models/Application');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const logAction = require('../utils/audit');
const { applyTransition } = require('../services/applicationService');

/** Recruiters only ever see drives assigned to them. */
async function ownedDrive(driveId, user) {
  const drive = await Drive.findOne({ _id: driveId, recruiter: user._id });
  if (!drive) throw new ApiError(404, 'Drive not found or not assigned to you');
  return drive;
}

exports.listDrives = asyncHandler(async (req, res) => {
  const [drives, counts] = await Promise.all([
    Drive.find({ recruiter: req.user._id }).sort({ deadline: -1 }).lean(),
    Application.aggregate([
      { $lookup: { from: 'drives', localField: 'driveId', foreignField: '_id', as: 'd' } },
      { $unwind: '$d' },
      { $match: { 'd.recruiter': req.user._id } },
      { $group: { _id: { driveId: '$driveId', status: '$status' }, n: { $sum: 1 } } },
    ]),
  ]);
  const stats = {};
  counts.forEach(({ _id, n }) => {
    const k = String(_id.driveId);
    stats[k] = stats[k] || {};
    stats[k][_id.status] = n;
  });
  res.json({ success: true, drives: drives.map((d) => ({ ...d, pipeline: stats[String(d._id)] || {} })) });
});

/**
 * GET /api/recruiter/drives/:driveId/applicants?status=
 * Applications can only exist for students who passed the eligibility filter at apply time.
 */
exports.getApplicants = asyncHandler(async (req, res) => {
  const drive = await ownedDrive(req.params.driveId, req.user);
  const filter = { driveId: drive._id };
  if (req.query.status) filter.status = req.query.status;

  const applicants = await Application.find(filter)
    .sort({ appliedAt: 1 })
    .populate('studentId', 'name email profile')
    .lean();

  res.json({
    success: true,
    drive,
    applicants: applicants.map(({ studentId, ...a }) => ({ ...a, student: studentId })),
  });
});

/** PATCH /api/recruiter/applications/:id/status */
exports.updateStatus = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.params.id);
  if (!application) throw new ApiError(404, 'Application not found');
  const drive = await ownedDrive(application.driveId, req.user);

  await applyTransition(application, drive, req.body, req.user._id);
  await logAction('APPLICATION_STATUS_UPDATED', req.user._id, {
    applicationId: application._id, driveId: drive._id, status: application.status,
  });
  res.json({ success: true, application });
});

/**
 * PATCH /api/recruiter/drives/:driveId/applications/bulk-status
 * For status=Interview, `interview.startsAt` + `interview.slotMinutes` allocate
 * back-to-back slots in the order the applicants were selected.
 * One bad row never blocks the rest: the response reports per-application results.
 */
exports.bulkUpdateStatus = asyncHandler(async (req, res) => {
  const drive = await ownedDrive(req.params.driveId, req.user);
  const { applicationIds, status, remarks, offerCtc, interview = {} } = req.body;

  const found = await Application.find({ _id: { $in: applicationIds }, driveId: drive._id });
  const byId = new Map(found.map((a) => [String(a._id), a]));
  const slotMs = (interview.slotMinutes || 30) * 60000;
  const base = interview.startsAt ? new Date(interview.startsAt).getTime() : null;

  const updated = [];
  const failed = [];
  let slotIndex = 0;

  for (const id of applicationIds) {
    const application = byId.get(String(id));
    if (!application) {
      failed.push({ applicationId: id, message: 'Not found in this drive' });
      continue;
    }
    try {
      const payload = { status, remarks, offerCtc };
      if (status === 'Interview') {
        payload.interviewSlot = {
          startsAt: base ? new Date(base + slotIndex * slotMs) : null,
          endsAt: base ? new Date(base + (slotIndex + 1) * slotMs) : null,
          mode: interview.mode,
          location: interview.location,
        };
      }
      await applyTransition(application, drive, payload, req.user._id);
      if (status === 'Interview') slotIndex += 1;
      updated.push(String(application._id));
    } catch (err) {
      failed.push({ applicationId: id, message: err.message });
    }
  }

  await logAction('APPLICATIONS_BULK_STATUS_UPDATED', req.user._id, {
    driveId: drive._id, status, updated: updated.length, failed: failed.length,
  });
  res.json({
    success: true,
    message: `${updated.length} updated, ${failed.length} skipped`,
    updated,
    failed,
  });
});
