/**
 * Single source of truth for drive eligibility.
 * Used by the student feed (badges) AND the apply endpoint (enforcement).
 */
function evaluateEligibility(profile = {}, drive) {
  const reasons = [];
  const cgpa = profile.cgpa ?? 0;
  const backlogs = profile.activeBacklogs ?? 0;
  const dept = (profile.department || '').toUpperCase();
  const branches = (drive.allowedBranches || []).map((b) => b.toUpperCase());

  if (cgpa < drive.minCgpa) reasons.push(`CGPA < ${drive.minCgpa}`);
  if (backlogs > drive.maxBacklogs) {
    reasons.push(`Active backlogs (${backlogs}) exceed limit of ${drive.maxBacklogs}`);
  }
  if (!branches.includes('ALL') && !branches.includes(dept)) {
    reasons.push(`Branch ${dept || 'N/A'} not allowed`);
  }
  return { eligible: reasons.length === 0, reasons };
}

module.exports = { evaluateEligibility };
