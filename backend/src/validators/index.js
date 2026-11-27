const { body, param } = require('express-validator');
const { STATUSES } = require('../models/Application');

const mongoIdParam = (name) => param(name).isMongoId().withMessage(`Invalid ${name}`);
const strongPassword = (field = 'password') =>
  body(field)
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/[A-Za-z]/).withMessage('Password must contain a letter')
    .matches(/\d/).withMessage('Password must contain a number');

exports.mongoIdParam = mongoIdParam;

exports.register = [
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail({ gmail_remove_dots: false }),
  body('rollNumber').trim().notEmpty().withMessage('Roll number is required'),
  strongPassword(),
];

exports.login = [
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail({ gmail_remove_dots: false }),
  body('password').notEmpty().withMessage('Password is required'),
  body('role').optional().isIn(['admin', 'student', 'recruiter']).withMessage('Invalid role'),
];

exports.recruiter = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail({ gmail_remove_dots: false }),
  body('company').trim().notEmpty().withMessage('Company is required'),
  strongPassword(),
];

exports.drive = (isUpdate = false) => {
  const f = (chain) => (isUpdate ? chain.optional() : chain);
  return [
    f(body('companyName').trim().notEmpty().withMessage('Company name is required')),
    f(body('jobRole').trim().notEmpty().withMessage('Job role is required')),
    f(body('description').trim().notEmpty().withMessage('Description is required')),
    body('location').optional().trim(),
    f(body('minCgpa').isFloat({ min: 0, max: 10 }).withMessage('Minimum CGPA must be between 0 and 10').toFloat()),
    f(body('allowedBranches').isArray({ min: 1 }).withMessage('Select at least one branch (or ALL)')),
    body('allowedBranches.*').optional().isString().trim().toUpperCase().notEmpty(),
    f(body('maxBacklogs').isInt({ min: 0 }).withMessage('Max backlogs must be 0 or more').toInt()),
    f(body('package').isFloat({ gt: 0 }).withMessage('Package (LPA) must be greater than 0').toFloat()),
    f(body('deadline').isISO8601().withMessage('Valid deadline is required').toDate()),
    ...(isUpdate
      ? [body('isActive').optional().isBoolean().toBoolean()]
      : [body('deadline').custom((v) => v > new Date()).withMessage('Deadline must be in the future')]),
    body('recruiterId').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid recruiter'),
  ];
};

const interviewRules = (prefix) => [
  body(`${prefix}.startsAt`).optional().isISO8601().withMessage('Valid interview start time required').toDate(),
  body(`${prefix}.mode`).optional().isIn(['Online', 'Onsite']),
  body(`${prefix}.location`).optional().trim(),
];

exports.statusUpdate = [
  mongoIdParam('id'),
  body('status').isIn(STATUSES).withMessage('Invalid status'),
  body('remarks').optional().trim().isLength({ max: 500 }),
  body('offerCtc').optional().isFloat({ gt: 0 }).toFloat(),
  ...interviewRules('interviewSlot'),
  body('interviewSlot.durationMinutes').optional().isInt({ min: 5, max: 480 }).toInt(),
];

exports.bulkStatusUpdate = [
  mongoIdParam('driveId'),
  body('applicationIds').isArray({ min: 1, max: 500 }).withMessage('Select 1-500 applications'),
  body('applicationIds.*').isMongoId().withMessage('Invalid application id'),
  body('status').isIn(STATUSES).withMessage('Invalid status'),
  body('remarks').optional().trim().isLength({ max: 500 }),
  body('offerCtc').optional().isFloat({ gt: 0 }).toFloat(),
  ...interviewRules('interview'),
  body('interview.slotMinutes').optional().isInt({ min: 5, max: 480 }).toInt(),
];

exports.profileUpdate = [
  body('resumeUrl').trim().isURL({ require_protocol: true }).withMessage('Enter a valid resume URL (https://...)'),
];
