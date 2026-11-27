const mongoose = require('mongoose');

const STATUSES = ['Applied', 'Shortlisted', 'OA', 'Interview', 'Offered', 'Rejected'];

const applicationSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    driveId: { type: mongoose.Schema.Types.ObjectId, ref: 'Drive', required: true },
    status: { type: String, enum: STATUSES, default: 'Applied' },
    appliedAt: { type: Date, default: Date.now },
    interviewSlot: {
      startsAt: Date,
      endsAt: Date,
      mode: { type: String, enum: ['Online', 'Onsite'], default: 'Online' },
      location: String, // meeting link or room
    },
    offerCtc: Number, // LPA, set when status becomes Offered
    remarks: { type: String, trim: true, maxlength: 500 },
    statusHistory: [
      {
        _id: false,
        status: { type: String, enum: STATUSES },
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        changedAt: { type: Date, default: Date.now },
        note: String,
      },
    ],
  },
  { timestamps: true }
);

// One application per student per drive (also guards against double-click races)
applicationSchema.index({ studentId: 1, driveId: 1 }, { unique: true });
applicationSchema.index({ driveId: 1, status: 1 });

module.exports = mongoose.model('Application', applicationSchema);
module.exports.STATUSES = STATUSES;
