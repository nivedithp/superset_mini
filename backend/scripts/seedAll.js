require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Drive = require('../src/models/Drive');

(async () => {
  const { MONGO_URI, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!MONGO_URI) {
    console.error('Set MONGO_URI in .env');
    process.exit(1);
  }

  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB for seeding');

  // 1. Seed / Update Admin
  const adminEmail = (ADMIN_EMAIL || 'tpo@college.edu').toLowerCase();
  const adminPass = ADMIN_PASSWORD || 'ChangeMe123';
  const admin = await User.findOneAndUpdate(
    { email: adminEmail },
    {
      $set: {
        name: ADMIN_NAME || 'TPO Admin',
        role: 'admin',
        isRegistered: true,
        isActive: true,
        passwordHash: await User.hashPassword(adminPass),
      },
      $setOnInsert: { email: adminEmail },
    },
    { upsert: true, new: true }
  );
  console.log(`✓ Admin ready: ${adminEmail} (Password: ${adminPass})`);

  // 2. Seed / Update Recruiters
  const googleRecruiter = await User.findOneAndUpdate(
    { email: 'recruiter@google.com' },
    {
      $set: {
        name: 'Google Campus Recruiter',
        role: 'recruiter',
        company: 'Google',
        isRegistered: true,
        isActive: true,
        passwordHash: await User.hashPassword('Password123'),
      },
      $setOnInsert: { email: 'recruiter@google.com' },
    },
    { upsert: true, new: true }
  );
  console.log(`✓ Recruiter ready: recruiter@google.com (Password: Password123)`);

  const msRecruiter = await User.findOneAndUpdate(
    { email: 'recruiter@microsoft.com' },
    {
      $set: {
        name: 'Microsoft University Talent',
        role: 'recruiter',
        company: 'Microsoft',
        isRegistered: true,
        isActive: true,
        passwordHash: await User.hashPassword('Password123'),
      },
      $setOnInsert: { email: 'recruiter@microsoft.com' },
    },
    { upsert: true, new: true }
  );
  console.log(`✓ Recruiter ready: recruiter@microsoft.com (Password: Password123)`);

  // 3. Seed Students
  // Student 1: Aarav (Already registered, ready to sign in)
  await User.findOneAndUpdate(
    { email: 'aarav@college.edu' },
    {
      $set: {
        name: 'Aarav Mehta',
        role: 'student',
        isRegistered: true,
        isActive: true,
        passwordHash: await User.hashPassword('Password123'),
        profile: {
          rollNumber: '21CS001',
          department: 'CSE',
          cgpa: 8.4,
          activeBacklogs: 0,
          resumeUrl: 'https://drive.example.com/aarav',
        },
      },
      $setOnInsert: { email: 'aarav@college.edu' },
    },
    { upsert: true, new: true }
  );
  console.log(`✓ Registered student: aarav@college.edu (Roll: 21CS001, Password: Password123)`);

  // Student 2: Diya (Already registered, ready to sign in)
  await User.findOneAndUpdate(
    { email: 'diya@college.edu' },
    {
      $set: {
        name: 'Diya Nair',
        role: 'student',
        isRegistered: true,
        isActive: true,
        passwordHash: await User.hashPassword('Password123'),
        profile: {
          rollNumber: '21IT014',
          department: 'IT',
          cgpa: 7.1,
          activeBacklogs: 1,
          resumeUrl: 'https://drive.example.com/diya',
        },
      },
      $setOnInsert: { email: 'diya@college.edu' },
    },
    { upsert: true, new: true }
  );
  console.log(`✓ Registered student: diya@college.edu (Roll: 21IT014, Password: Password123)`);

  // Student 3: Rohan (Pre-loaded / Unclaimed - for testing Claim Account)
  await User.findOneAndUpdate(
    { email: 'rohan@college.edu' },
    {
      $set: {
        name: 'Rohan Das',
        role: 'student',
        isRegistered: false,
        isActive: true,
        profile: {
          rollNumber: '21EC022',
          department: 'ECE',
          cgpa: 6.4,
          activeBacklogs: 2,
        },
      },
      $unset: { passwordHash: 1 },
      $setOnInsert: { email: 'rohan@college.edu' },
    },
    { upsert: true, new: true }
  );
  console.log(`✓ Unclaimed student: rohan@college.edu (Roll: 21EC022, ready to Claim)`);

  // 4. Sample Drives
  const thirtyDaysAhead = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const fortyFiveDaysAhead = new Date(Date.now() + 45 * 24 * 60 * 60 * 1000);

  await Drive.findOneAndUpdate(
    { companyName: 'Google', jobRole: 'Software Development Engineer' },
    {
      $set: {
        companyName: 'Google',
        jobRole: 'Software Development Engineer',
        description: 'Design and build large-scale distributed systems and web applications.',
        location: 'Bengaluru / Hyderabad',
        minCgpa: 7.5,
        allowedBranches: ['CSE', 'IT'],
        maxBacklogs: 0,
        package: 25,
        deadline: thirtyDaysAhead,
        isActive: true,
        createdBy: admin._id,
        recruiter: googleRecruiter._id,
      },
    },
    { upsert: true, new: true }
  );

  await Drive.findOneAndUpdate(
    { companyName: 'Microsoft', jobRole: 'Full Stack Engineer' },
    {
      $set: {
        companyName: 'Microsoft',
        jobRole: 'Full Stack Engineer',
        description: 'Work on Microsoft 365 and Azure cloud platforms.',
        location: 'Hyderabad / Noida',
        minCgpa: 6.5,
        allowedBranches: ['CSE', 'IT', 'ECE'],
        maxBacklogs: 1,
        package: 20,
        deadline: fortyFiveDaysAhead,
        isActive: true,
        createdBy: admin._id,
        recruiter: msRecruiter._id,
      },
    },
    { upsert: true, new: true }
  );
  console.log('✓ Sample placement drives created');

  await mongoose.disconnect();
  console.log('Seeding completed successfully!');
})();
