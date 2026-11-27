const User = require('../models/User');
const Drive = require('../models/Drive');
const Application = require('../models/Application');
const AuditLog = require('../models/AuditLog');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const logAction = require('../utils/audit');
const { parseStudentSheet } = require('../utils/studentSheet');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/* ----------------------------- Students ----------------------------- */

/** POST /api/admin/students/upload  (multipart: file) -- upsert by email, never touches passwords */
exports.uploadStudents = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Attach a CSV or Excel file in the "file" field');

  const { valid, errors, totalRows } = parseStudentSheet(req.file.buffer);
  const failures = [...errors];
  let inserted = 0;
  let updated = 0;

  if (valid.length) {
    const ops = valid.map((s) => {
      const set = {
        name: s.name,
        'profile.rollNumber': s.rollNumber,
        'profile.department': s.department,
        'profile.cgpa': s.cgpa,
        'profile.activeBacklogs': s.activeBacklogs,
      };
      if (s.resumeUrl) set['profile.resumeUrl'] = s.resumeUrl;
      return {
        updateOne: {
          // role filter: an upload can never overwrite an admin/recruiter account
          filter: { email: s.email, role: 'student' },
          update: { $set: set, $setOnInsert: { email: s.email, role: 'student', isRegistered: false, isActive: true } },
          upsert: true,
        },
      };
    });

    let result;
    try {
      result = await User.bulkWrite(ops, { ordered: false });
    } catch (err) {
      if (!err.writeErrors || !err.writeErrors.length) throw err;
      result = err.result;
      err.writeErrors.forEach((e) => {
        const row = valid[e.index] ? valid[e.index].row : undefined;
        failures.push({
          row,
          message: e.code === 11000
            ? 'Email or roll number already belongs to a different record'
            : e.errmsg || 'Write failed',
        });
      });
    }
    inserted = (result && (result.upsertedCount ?? result.nUpserted)) || 0;
    updated = (result && (result.modifiedCount ?? result.nModified)) || 0;
  }

  failures.sort((a, b) => (a.row || 0) - (b.row || 0));
  await logAction('STUDENTS_BULK_UPLOAD', req.user._id, {
    fileName: req.file.originalname, totalRows, inserted, updated, failed: failures.length,
  });

  res.status(failures.length === totalRows ? 422 : 200).json({
    success: failures.length !== totalRows,
    message: `${inserted} added, ${updated} updated, ${failures.length} failed`,
    summary: { totalRows, inserted, updated, failed: failures.length },
    errors: failures,
  });
});

/** GET /api/admin/students?page=&limit=&q=&department=&registered= */
exports.listStudents = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const filter = { role: 'student' };

  if (req.query.department) filter['profile.department'] = String(req.query.department).toUpperCase();
  if (req.query.registered) filter.isRegistered = req.query.registered === 'true';
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(String(req.query.q).trim()), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { 'profile.rollNumber': rx }];
  }

  const [students, total] = await Promise.all([
    User.find(filter).sort({ 'profile.rollNumber': 1 }).skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter),
  ]);
  res.json({ success: true, students, page, limit, total, pages: Math.ceil(total / limit) });
});

/** POST /api/admin/students -- add a single unclaimed student */
exports.createStudent = asyncHandler(async (req, res) => {
  const { name, email, rollNumber, department, cgpa, activeBacklogs } = req.body;
  if (!name || !email || !rollNumber) {
    throw new ApiError(400, 'Name, email, and roll number are required');
  }
  const normalizedEmail = String(email).trim().toLowerCase();
  const normalizedRoll = String(rollNumber).trim().toUpperCase();

  const exists = await User.findOne({
    $or: [{ email: normalizedEmail }, { 'profile.rollNumber': normalizedRoll }],
  });
  if (exists) {
    throw new ApiError(409, 'A student with this email or roll number already exists');
  }

  const student = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    role: 'student',
    isRegistered: false,
    isActive: true,
    profile: {
      rollNumber: normalizedRoll,
      department: (department || 'CSE').toUpperCase(),
      cgpa: cgpa != null ? Number(cgpa) : 0,
      activeBacklogs: activeBacklogs != null ? parseInt(activeBacklogs, 10) : 0,
    },
  });

  await logAction('STUDENT_CREATED', req.user._id, {
    studentId: student._id,
    email: normalizedEmail,
    rollNumber: normalizedRoll,
  });

  res.status(201).json({ success: true, student });
});

/* ----------------------------- Recruiters ----------------------------- */

exports.createRecruiter = asyncHandler(async (req, res) => {
  const { name, email, company, password } = req.body;
  if (await User.exists({ email })) throw new ApiError(409, 'An account with this email already exists');

  const recruiter = await User.create({
    name, email, company, role: 'recruiter', isRegistered: true,
    passwordHash: await User.hashPassword(password),
  });
  await logAction('RECRUITER_CREATED', req.user._id, { recruiterId: recruiter._id, company });
  res.status(201).json({ success: true, recruiter });
});

exports.listRecruiters = asyncHandler(async (req, res) => {
  const recruiters = await User.find({ role: 'recruiter' }).sort({ company: 1 });
  res.json({ success: true, recruiters });
});

/* ------------------------------- Drives ------------------------------- */

async function assertRecruiter(id) {
  if (!id) return;
  if (!(await User.exists({ _id: id, role: 'recruiter' }))) throw new ApiError(400, 'Selected recruiter does not exist');
}

exports.createDrive = asyncHandler(async (req, res) => {
  const { recruiterId, ...fields } = req.body;
  await assertRecruiter(recruiterId);
  const drive = await Drive.create({ ...fields, recruiter: recruiterId || undefined, createdBy: req.user._id });
  await logAction('DRIVE_CREATED', req.user._id, { driveId: drive._id, company: drive.companyName });
  res.status(201).json({ success: true, drive });
});

const UPDATABLE = ['companyName', 'jobRole', 'description', 'location', 'minCgpa',
  'allowedBranches', 'maxBacklogs', 'package', 'deadline', 'isActive'];

exports.updateDrive = asyncHandler(async (req, res) => {
  const drive = await Drive.findById(req.params.id);
  if (!drive) throw new ApiError(404, 'Drive not found');

  UPDATABLE.forEach((k) => { if (req.body[k] !== undefined) drive[k] = req.body[k]; });
  if (req.body.recruiterId !== undefined) {
    await assertRecruiter(req.body.recruiterId);
    drive.recruiter = req.body.recruiterId || undefined;
  }
  await drive.save();
  await logAction('DRIVE_UPDATED', req.user._id, { driveId: drive._id, changes: Object.keys(req.body) });
  res.json({ success: true, drive });
});

exports.listDrives = asyncHandler(async (req, res) => {
  const [drives, counts] = await Promise.all([
    Drive.find().sort({ createdAt: -1 }).populate('recruiter', 'name company email').lean(),
    Application.aggregate([
      {
        $group: {
          _id: '$driveId',
          applicants: { $sum: 1 },
          offered: { $sum: { $cond: [{ $eq: ['$status', 'Offered'] }, 1, 0] } },
        },
      },
    ]),
  ]);
  const byDrive = new Map(counts.map((c) => [String(c._id), c]));
  const now = new Date();
  const data = drives.map((d) => {
    const c = byDrive.get(String(d._id));
    return { ...d, applicants: c ? c.applicants : 0, offered: c ? c.offered : 0, isOpen: d.isActive && d.deadline >= now };
  });
  res.json({ success: true, drives: data });
});

/* ------------------------------ Analytics ------------------------------ */

exports.getAnalytics = asyncHandler(async (req, res) => {
  const now = new Date();

  const [offerAgg, deptTotals, funnel, driveFacet, registeredCount] = await Promise.all([
    // Best offer per student, then summary + department breakdown in one pass
    Application.aggregate([
      { $match: { status: 'Offered' } },
      { $group: { _id: '$studentId', bestCtc: { $max: '$offerCtc' } } },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'student' } },
      { $unwind: '$student' },
      {
        $facet: {
          summary: [{
            $group: {
              _id: null,
              placedStudents: { $sum: 1 },
              highestCtc: { $max: '$bestCtc' },
              averageCtc: { $avg: '$bestCtc' },
            },
          }],
          byDepartment: [{
            $group: { _id: '$student.profile.department', placed: { $sum: 1 }, averageCtc: { $avg: '$bestCtc' } },
          }],
        },
      },
    ]),
    User.aggregate([
      { $match: { role: 'student' } },
      { $group: { _id: '$profile.department', total: { $sum: 1 } } },
    ]),
    Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Drive.aggregate([{
      $facet: {
        total: [{ $count: 'n' }],
        active: [{ $match: { isActive: true, deadline: { $gte: now } } }, { $count: 'n' }],
        closed: [{ $match: { $or: [{ isActive: false }, { deadline: { $lt: now } }] } }, { $count: 'n' }],
        avgPackage: [{ $group: { _id: null, avg: { $avg: '$package' } } }],
      },
    }]),
    User.countDocuments({ role: 'student', isRegistered: true }),
  ]);

  const summary = (offerAgg[0] && offerAgg[0].summary[0]) || {};
  const placedByDept = new Map(((offerAgg[0] && offerAgg[0].byDepartment) || []).map((d) => [d._id, d]));
  const totalStudents = deptTotals.reduce((s, d) => s + d.total, 0);
  const placedStudents = summary.placedStudents || 0;
  const round = (n) => Math.round((n || 0) * 100) / 100;

  const departments = deptTotals
    .map((d) => {
      const p = placedByDept.get(d._id);
      const placed = p ? p.placed : 0;
      return {
        department: d._id || 'N/A',
        totalStudents: d.total,
        placed,
        percentage: d.total ? round((placed / d.total) * 100) : 0,
        averageCtc: round(p && p.averageCtc),
      };
    })
    .sort((a, b) => a.department.localeCompare(b.department));

  const n = (arr) => (arr && arr[0] ? arr[0].n : 0);
  const df = driveFacet[0];

  res.json({
    success: true,
    analytics: {
      overview: {
        totalStudents,
        registeredStudents: registeredCount,
        placedStudents,
        placementPercentage: totalStudents ? round((placedStudents / totalStudents) * 100) : 0,
        highestCtc: round(summary.highestCtc),
        averageCtc: round(summary.averageCtc),
      },
      departments,
      drives: {
        total: n(df.total),
        active: n(df.active),
        closed: n(df.closed),
        averagePackage: round(df.avgPackage[0] && df.avgPackage[0].avg),
      },
      applicationFunnel: funnel.reduce((acc, f) => ({ ...acc, [f._id]: f.count }), {}),
    },
  });
});

/* ------------------------------ Audit log ------------------------------ */

exports.listAuditLogs = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit, 10) || 25, 100);
  const [logs, total] = await Promise.all([
    AuditLog.find().sort({ timestamp: -1 }).skip((page - 1) * limit).limit(limit).populate('performedBy', 'name role'),
    AuditLog.countDocuments(),
  ]);
  res.json({ success: true, logs, page, total, pages: Math.ceil(total / limit) });
});
