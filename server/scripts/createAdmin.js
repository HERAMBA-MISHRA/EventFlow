/**
 * EventFlow — Secure Admin Provisioning CLI Script
 *
 * Usage:
 *   node server/scripts/createAdmin.js "<Full Name>" "<Email>" "<Password>"
 * Example:
 *   node server/scripts/createAdmin.js "Platform Admin" "admin@eventflow.dev" "MasterAdmin2026!"
 *
 * Security:
 * - Runs only in an authorized server/terminal environment.
 * - Password must be at least 12 characters.
 * - Password hashed using Argon2id with production memory/time cost parameters.
 * - Never prints or leaks plaintext passwords in logs or output.
 */

import dotenv from 'dotenv';
import { connectDB, disconnectDB } from '../config/db.js';
import Organizer from '../models/Organizer.js';
import { hashPassword } from '../utils/password.js';

dotenv.config();

async function createAdmin() {
  const args = process.argv.slice(2);
  const name = args[0]?.trim();
  const email = args[1]?.trim().toLowerCase();
  const password = args[2];

  if (!name || !email || !password) {
    console.error('Error: Missing required arguments.');
    console.error('Usage: node server/scripts/createAdmin.js "<Full Name>" "<Email>" "<Password>"');
    process.exit(1);
  }

  if (password.length < 12) {
    console.error('Error: Admin password must be at least 12 characters long.');
    process.exit(1);
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    console.error('Error: Invalid email address format.');
    process.exit(1);
  }

  console.log('[Admin Provisioning] Connecting to database...');
  await connectDB();

  try {
    const existing = await Organizer.findOne({ email });
    if (existing) {
      console.error(`Error: An account with email [${email}] already exists with role [${existing.role}].`);
      process.exit(1);
    }

    const passwordHash = await hashPassword(password);

    const adminUser = await Organizer.create({
      name,
      email,
      passwordHash,
      role: 'admin',
    });

    console.log('\n======================================================');
    console.log('  Admin Account Provisioned Successfully!');
    console.log('======================================================');
    console.log(`  ID:    ${adminUser._id}`);
    console.log(`  Name:  ${adminUser.name}`);
    console.log(`  Email: ${adminUser.email}`);
    console.log(`  Role:  ${adminUser.role}`);
    console.log('======================================================\n');
  } catch (err) {
    console.error('[Admin Provisioning] Fatal error:', err.message);
    process.exit(1);
  } finally {
    await disconnectDB();
  }
}

createAdmin();
