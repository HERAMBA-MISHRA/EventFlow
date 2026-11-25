/**
 * EventFlow — Secure Admin Provisioning CLI Script
 *
 * Usage (Interactive — Recommended, masks password input):
 *   npm run admin:create
 *   or: node server/scripts/createAdmin.js
 *
 * Security:
 * - Runs only in an authorized server/terminal environment.
 * - Prompts interactively with masked password input to avoid exposing passwords
 *   in shell history, process listings, or logs.
 * - Password must be at least 12 characters.
 * - Password hashed using Argon2id with production memory/time cost parameters.
 * - Never prints or leaks plaintext passwords in logs or output.
 */

import dotenv from 'dotenv';
import readline from 'readline';
import { connectDB, disconnectDB } from '../config/db.js';
import Organizer from '../models/Organizer.js';
import { hashPassword } from '../utils/password.js';

dotenv.config();

/**
 * Prompts the terminal user for a single line of text.
 */
function promptText(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

/**
 * Prompts for a password with masked (`*`) echo when running in an interactive TTY.
 * Falls back to muted readline when stdin is piped.
 */
function promptMaskedPassword(question) {
  return new Promise((resolve) => {
    if (!process.stdin.isTTY) {
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
        terminal: false,
      });
      process.stdout.write(question);
      rl.once('line', (line) => {
        rl.close();
        process.stdout.write('\n');
        resolve(line);
      });
      return;
    }

    const stdin = process.stdin;
    const stdout = process.stdout;
    stdout.write(question);

    let password = '';
    const wasRaw = stdin.isRaw;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');

    const onData = (ch) => {
      if (ch === '\r' || ch === '\n' || ch === '\u0004') {
        stdin.setRawMode(Boolean(wasRaw));
        stdin.pause();
        stdin.removeListener('data', onData);
        stdout.write('\n');
        resolve(password);
      } else if (ch === '\u0003') {
        // Ctrl+C
        stdin.setRawMode(Boolean(wasRaw));
        stdout.write('\nCancelled.\n');
        process.exit(130);
      } else if (ch === '\u007f' || ch === '\b') {
        if (password.length > 0) {
          password = password.slice(0, -1);
          stdout.write('\b \b');
        }
      } else {
        password += ch;
        stdout.write('*');
      }
    };

    stdin.on('data', onData);
  });
}

async function createAdmin() {
  const args = process.argv.slice(2);

  if (args.length >= 3) {
    console.warn(
      '[Security Notice] Passing passwords as command-line arguments exposes them in shell history and process lists. Please run `npm run admin:create` without password arguments to use masked interactive input.'
    );
  }

  let name = args[0]?.trim() || '';
  let email = args[1]?.trim().toLowerCase() || '';
  let password = args[2] || '';

  if (!name) {
    name = await promptText('Administrator Full Name: ');
  }
  if (!email) {
    email = (await promptText('Administrator Email: ')).toLowerCase();
  }
  if (!password) {
    password = await promptMaskedPassword('Administrator Password (min 12 chars): ');
    const confirm = await promptMaskedPassword('Confirm Administrator Password: ');
    if (password !== confirm) {
      console.error('Error: Passwords do not match.');
      process.exit(1);
    }
  }

  if (!name || name.length < 2) {
    console.error('Error: Name must be at least 2 characters long.');
    process.exit(1);
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || !emailRegex.test(email)) {
    console.error('Error: Invalid email address format.');
    process.exit(1);
  }

  if (!password || password.length < 12) {
    console.error('Error: Admin password must be at least 12 characters long.');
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
      status: 'active',
    });

    console.log('\n======================================================');
    console.log('  Admin Account Provisioned Successfully!');
    console.log('======================================================');
    console.log(`  ID:     ${adminUser._id}`);
    console.log(`  Name:   ${adminUser.name}`);
    console.log(`  Email:  ${adminUser.email}`);
    console.log(`  Role:   ${adminUser.role}`);
    console.log(`  Status: ${adminUser.status}`);
    console.log('======================================================\n');
  } catch (err) {
    console.error('[Admin Provisioning] Fatal error:', err.message);
    process.exit(1);
  } finally {
    await disconnectDB();
  }
}

createAdmin();
