require('dotenv').config();
const bcrypt = require('bcrypt');
const connectDatabase = require('./src/config/database');
const User = require('./src/models/user.model');

async function seedSuperAdmin() {
  const { SUPER_ADMIN_EMAIL: email, SUPER_ADMIN_PASSWORD: password } = process.env;
  if (!email) throw new Error('Set SUPER_ADMIN_EMAIL in server/.env.');

  await connectDatabase();
  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    if (existing.role !== 'super_admin') {
      existing.role = 'super_admin';
      existing.clubId = null;
      await existing.save();
      console.log('Existing account promoted to super_admin.');
    } else {
      console.log('Super admin already exists.');
    }
    return;
  }

  if (!password) throw new Error('Set SUPER_ADMIN_PASSWORD to create a new super admin account.');
  if (password.length < 6) throw new Error('SUPER_ADMIN_PASSWORD must be at least 6 characters.');
  await User.create({
    name: 'Super Admin',
    email: normalizedEmail,
    password: await bcrypt.hash(password, 10),
    role: 'super_admin',
  });
  console.log('Super admin created.');
}

seedSuperAdmin()
  .catch((error) => {
    console.error('Admin seed failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    const mongoose = require('mongoose');
    await mongoose.disconnect();
  });
