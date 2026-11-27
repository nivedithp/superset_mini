const mongoose = require('mongoose');

const driveSchema = new mongoose.Schema(
  {
    companyName: { type: String, required: true, trim: true, maxlength: 120 },
    jobRole: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    location: { type: String, trim: true },
    // Eligibility rules
    minCgpa: { type: Number, required: true, min: 0, max: 10 },
    allowedBranches: {
      type: [{ type: String, trim: true, uppercase: true }],
      validate: [(v) => v.length > 0, 'At least one branch is required (use ALL for every branch)'],
    },
    maxBacklogs: { type: Number, required: true, min: 0, default: 0 },
    package: { type: Number, required: true, min: 0 }, // CTC in LPA
    deadline: { type: Date, required: true },
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // Recruiter who manages this drive's pipeline
    recruiter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  },
  { timestamps: true }
);

driveSchema.index({ isActive: 1, deadline: 1 });

module.exports = mongoose.model('Drive', driveSchema);
