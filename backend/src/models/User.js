const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const ROLES = ['admin', 'student', 'recruiter'];

const profileSchema = new mongoose.Schema(
  {
    rollNumber: { type: String, trim: true, uppercase: true },
    department: { type: String, trim: true, uppercase: true },
    cgpa: { type: Number, min: 0, max: 10 },
    activeBacklogs: { type: Number, min: 0, default: 0 },
    resumeUrl: { type: String, trim: true },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, select: false },
    role: { type: String, enum: ROLES, default: 'student', index: true },
    // Student academic record. Seeded by the TPO via bulk upload; locked for students.
    profile: profileSchema,
    // Recruiter only
    company: { type: String, trim: true },
    // Students are pre-loaded by the TPO and "claim" their record on registration.
    isRegistered: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    lastLoginAt: Date,
  },
  { timestamps: true }
);

userSchema.index({ 'profile.rollNumber': 1 }, { unique: true, sparse: true });
userSchema.index({ role: 1, 'profile.department': 1 });

userSchema.statics.hashPassword = (plain) => bcrypt.hash(plain, 12);
userSchema.methods.comparePassword = async function (plain) {
  if (!this.passwordHash) return false;
  if (this.passwordHash.startsWith('$2')) {
    return bcrypt.compare(plain, this.passwordHash);
  }
  if (this.passwordHash === plain) {
    this.passwordHash = await bcrypt.hash(plain, 12);
    await this.save();
    return true;
  }
  return false;
};
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);
module.exports.ROLES = ROLES;
