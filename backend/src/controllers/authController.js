const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const logAction = require('../utils/audit');

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

/**
 * POST /api/auth/register  (students only)
 * Students cannot invent academic data: they claim the record the TPO uploaded,
 * verified by email + roll number.
 */
exports.register = asyncHandler(async (req, res) => {
  const { email, rollNumber, password } = req.body;
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const normalizedRoll = String(rollNumber || '').trim().toUpperCase();

  const student = await User.findOne({
    email: normalizedEmail,
    role: 'student',
    'profile.rollNumber': normalizedRoll,
  }).select('+passwordHash');

  if (!student) {
    throw new ApiError(403, 'No student record matches this email and roll number. Contact your TPO.');
  }
  if (student.isRegistered && student.passwordHash) {
    throw new ApiError(409, 'This account is already registered. Please sign in.');
  }

  student.passwordHash = await User.hashPassword(password);
  student.isRegistered = true;
  student.lastLoginAt = new Date();
  await student.save();
  await logAction('STUDENT_REGISTERED', student._id, { email: normalizedEmail });

  res.status(201).json({ success: true, token: signToken(student), user: student });
});

/** POST /api/auth/login  -- optional `role` pins the request to a role-specific portal */
exports.login = asyncHandler(async (req, res) => {
  const { email, password, role } = req.body;
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (user && user.role === 'student' && (!user.isRegistered || !user.passwordHash)) {
    throw new ApiError(
      400,
      'This student account has not been activated yet. Please click "Claim your account" below to set your password.'
    );
  }

  const valid = user && user.passwordHash && (await user.comparePassword(password));
  if (!valid) throw new ApiError(401, 'Invalid email or password');
  if (!user.isActive) throw new ApiError(403, 'Your account has been deactivated');
  if (role && user.role !== role) {
    throw new ApiError(403, `This account is not a ${role} account. Use the correct login portal.`);
  }

  user.lastLoginAt = new Date();
  await user.save();
  res.json({ success: true, token: signToken(user), user });
});

exports.me = asyncHandler(async (req, res) => res.json({ success: true, user: req.user }));
