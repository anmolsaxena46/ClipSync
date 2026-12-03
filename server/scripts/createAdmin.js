// Usage: ADMIN_EMAIL=you@uni.edu ADMIN_PASSWORD='long-password' npm run seed:admin
const mongoose = require('mongoose');
const env = require('../src/config/env');
const User = require('../src/models/User');

(async () => {
  const email = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email || password.length < 8) {
    console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (min 8 chars).');
    process.exit(1);
  }
  await mongoose.connect(env.MONGO_URI);
  let user = await User.findOne({ email });
  if (user) {
    user.role = 'Admin';
    await user.save();
    console.log(`Promoted existing user ${email} to Admin.`);
  } else {
    user = await User.create({ name: process.env.ADMIN_NAME || 'Admin', email, password, role: 'Admin' });
    console.log(`Created admin ${email}.`);
  }
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
