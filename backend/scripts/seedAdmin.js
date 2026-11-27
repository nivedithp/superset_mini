require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../src/models/User');

(async () => {
  const { MONGO_URI, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!MONGO_URI || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error('Set MONGO_URI, ADMIN_EMAIL and ADMIN_PASSWORD in .env');
    process.exit(1);
  }
  await mongoose.connect(MONGO_URI);
  const email = ADMIN_EMAIL.toLowerCase();
  const passwordHash = await User.hashPassword(ADMIN_PASSWORD);
  await User.findOneAndUpdate(
    { email },
    {
      $set: {
        name: ADMIN_NAME || 'TPO Admin',
        role: 'admin',
        isRegistered: true,
        isActive: true,
        passwordHash,
      },
      $setOnInsert: { email },
    },
    { upsert: true, new: true }
  );
  console.log(`Admin created/updated: ${email}`);
  await mongoose.disconnect();
})();
