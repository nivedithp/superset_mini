const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function run() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/placement_portal');
  const hash = await bcrypt.hash('Password123', 10);
  await mongoose.connection.db.collection('users').updateOne(
    { email: 'mojithraj@gmail.com' },
    { $set: { passwordHash: hash } }
  );
  console.log('mojithraj@gmail.com password reset to Password123');
  process.exit(0);
}
run();
