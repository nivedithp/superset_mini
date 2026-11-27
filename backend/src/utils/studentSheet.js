const XLSX = require('xlsx');
const ApiError = require('./ApiError');

const MAX_ROWS = 5000;
const HEADER_MAP = {
  name: 'name', studentname: 'name',
  rollnumber: 'rollNumber', rollno: 'rollNumber', roll: 'rollNumber',
  email: 'email', emailid: 'email', emailaddress: 'email',
  department: 'department', dept: 'department', branch: 'department',
  cgpa: 'cgpa', gpa: 'cgpa',
  activebacklogs: 'activeBacklogs', backlogs: 'activeBacklogs',
  resumeurl: 'resumeUrl', resume: 'resumeUrl', resumelink: 'resumeUrl',
};
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const normKey = (h) => String(h).toLowerCase().replace(/[^a-z]/g, '');

/** Parses CSV / XLS / XLSX buffer into validated student rows + per-row errors. */
function parseStudentSheet(buffer) {
  let rows;
  try {
    const wb = XLSX.read(buffer, { type: 'buffer' });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    if (!sheet) throw new Error('empty');
    rows = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: false });
  } catch {
    throw new ApiError(400, 'Could not read the file. Upload a valid CSV or Excel sheet.');
  }
  if (!rows.length) throw new ApiError(400, 'The file contains no data rows.');
  if (rows.length > MAX_ROWS) throw new ApiError(400, `Maximum ${MAX_ROWS} rows per upload.`);

  const valid = [];
  const errors = [];
  const seenEmail = new Set();
  const seenRoll = new Set();

  rows.forEach((raw, i) => {
    const rowNo = i + 2; // header is row 1
    const r = {};
    for (const [k, v] of Object.entries(raw)) {
      const field = HEADER_MAP[normKey(k)];
      if (field) r[field] = typeof v === 'string' ? v.trim() : v;
    }
    const problems = [];
    if (!r.name) problems.push('name is required');
    if (!r.email || !EMAIL_RE.test(r.email)) problems.push('valid email is required');
    if (!r.rollNumber) problems.push('roll number is required');
    if (!r.department) problems.push('department is required');
    const cgpa = Number(r.cgpa);
    if (r.cgpa === '' || r.cgpa === undefined || Number.isNaN(cgpa) || cgpa < 0 || cgpa > 10) {
      problems.push('CGPA must be between 0 and 10');
    }
    const backlogs = r.activeBacklogs === '' || r.activeBacklogs === undefined ? 0 : Number(r.activeBacklogs);
    if (!Number.isInteger(backlogs) || backlogs < 0) problems.push('active backlogs must be a whole number >= 0');

    const email = (r.email || '').toLowerCase();
    const roll = (r.rollNumber || '').toString().toUpperCase();
    if (email && seenEmail.has(email)) problems.push('duplicate email in file');
    if (roll && seenRoll.has(roll)) problems.push('duplicate roll number in file');

    if (problems.length) return errors.push({ row: rowNo, message: problems.join('; ') });
    seenEmail.add(email);
    seenRoll.add(roll);
    valid.push({
      row: rowNo,
      name: r.name,
      email,
      rollNumber: roll,
      department: String(r.department).toUpperCase(),
      cgpa,
      activeBacklogs: backlogs,
      resumeUrl: r.resumeUrl || undefined,
    });
  });

  return { valid, errors, totalRows: rows.length };
}

module.exports = { parseStudentSheet };
