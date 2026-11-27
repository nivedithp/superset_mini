const ApiError = require('../utils/ApiError');

// Allowed pipeline moves. Offered / Rejected are terminal.
const TRANSITIONS = {
  Applied: ['Shortlisted', 'Rejected'],
  Shortlisted: ['OA', 'Interview', 'Rejected'],
  OA: ['Interview', 'Rejected'],
  Interview: ['Interview', 'Offered', 'Rejected'], // Interview -> Interview = reschedule
  Offered: [],
  Rejected: [],
};

/**
 * Applies one status change to an application document and saves it.
 * Shared by the single-update and bulk-update endpoints so rules live in one place.
 */
async function applyTransition(application, drive, payload, actorId) {
  const { status, interviewSlot, offerCtc, remarks } = payload;

  if (!(TRANSITIONS[application.status] || []).includes(status)) {
    throw new ApiError(400, `Cannot move from ${application.status} to ${status}`);
  }

  if (status === 'Interview') {
    const startsAt = interviewSlot && interviewSlot.startsAt ? new Date(interviewSlot.startsAt) : null;
    if (!startsAt || Number.isNaN(startsAt.getTime())) {
      throw new ApiError(400, 'An interview start time is required to schedule an interview');
    }
    const minutes = interviewSlot.durationMinutes || 30;
    application.interviewSlot = {
      startsAt,
      endsAt: interviewSlot.endsAt || new Date(startsAt.getTime() + minutes * 60000),
      mode: interviewSlot.mode || 'Online',
      location: interviewSlot.location || '',
    };
  }

  if (status === 'Offered') application.offerCtc = offerCtc || drive.package;
  if (remarks !== undefined) application.remarks = remarks;

  application.status = status;
  application.statusHistory.push({ status, changedBy: actorId, note: remarks });
  return application.save();
}

module.exports = { TRANSITIONS, applyTransition };
