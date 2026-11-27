const mongoose = require('mongoose');

module.exports = async function connectDB() {
  const { MONGO_URI, JWT_SECRET } = process.env;
  if (!MONGO_URI || !JWT_SECRET) {
    console.error('Missing MONGO_URI or JWT_SECRET in environment.');
    process.exit(1);
  }
  try {
    await mongoose.connect(MONGO_URI);
    console.log('MongoDB connected');
  } catch (err) {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  }
};
