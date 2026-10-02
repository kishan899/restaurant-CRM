/**
 * Seed script — creates the first super admin account.
 * Run once: node src/scripts/seedAdmin.js
 *
 * Set ADMIN_EMAIL and ADMIN_PASSWORD as env vars or edit the defaults below.
 */

import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../models/user.model.js';
import connectDB from '../config/db.js';

const ADMIN_EMAIL    = process.env.ADMIN_EMAIL    || 'admin@restaurantcrm.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin@123456';
const ADMIN_NAME     = process.env.ADMIN_NAME     || 'Super Admin';

(async () => {
  await connectDB();

  const existing = await User.findOne({ email: ADMIN_EMAIL });
  if (existing) {
    console.log(`⚠️  Admin already exists: ${ADMIN_EMAIL}`);
    process.exit(0);
  }

  await User.create({
    name:     ADMIN_NAME,
    email:    ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
    role:     'admin',
  });

  console.log(`✅ Admin created successfully!`);
  console.log(`   Email   : ${ADMIN_EMAIL}`);
  console.log(`   Password: ${ADMIN_PASSWORD}`);
  console.log(`   ⚠️  Change the password after first login!`);

  await mongoose.disconnect();
  process.exit(0);
})();
