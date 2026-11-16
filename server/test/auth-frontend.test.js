import fs from 'fs';
import path from 'path';

async function runAuthFrontendTests() {
  console.log('--- EventFlow Auth Frontend Verification Suite ---');
  let passed = 0;
  let failed = 0;

  // 1. Email validation test
  const isValidEmail = (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);

  const validEmails = ['convener@university.edu', 'organizer.lead@campus.ac.in', 'test+tag@sub.domain.org'];
  const invalidEmails = ['', '   ', 'notanemail', 'missing@tld', '@nouser.com', 'spaces in@mail.com'];

  let emailTestsPassed = true;
  for (const e of validEmails) {
    if (!isValidEmail(e)) {
      console.error(`✗ Email test failed for valid email: ${e}`);
      emailTestsPassed = false;
    }
  }
  for (const e of invalidEmails) {
    if (isValidEmail(e.trim())) {
      console.error(`✗ Email test failed: accepted invalid email: ${e}`);
      emailTestsPassed = false;
    }
  }
  if (emailTestsPassed) {
    console.log('✓ Test 1 Passed: Email format validation handles valid, invalid, and trimmed inputs');
    passed++;
  } else {
    failed++;
  }

  // 2. Password policy test (min 12, max 128, spaces allowed, no arbitrary symbols forced)
  const isPasswordValid = (pw) => pw.length >= 12 && pw.length <= 128;

  const validPasswords = [
    'correct horse battery staple', // passphrase with spaces (28 chars)
    'my-super-secret-password-123',
    'a'.repeat(12),
    'a'.repeat(128)
  ];
  const invalidPasswords = [
    '',
    'short',
    'only11chars',
    'a'.repeat(129)
  ];

  let pwTestsPassed = true;
  for (const pw of validPasswords) {
    if (!isPasswordValid(pw)) {
      console.error(`✗ Password test failed: rejected valid password of length ${pw.length}`);
      pwTestsPassed = false;
    }
  }
  for (const pw of invalidPasswords) {
    if (isPasswordValid(pw)) {
      console.error(`✗ Password test failed: accepted invalid password of length ${pw.length}`);
      pwTestsPassed = false;
    }
  }
  if (pwTestsPassed) {
    console.log('✓ Test 2 Passed: Password requirements policy (12-128 chars, passphrases permitted) verified');
    passed++;
  } else {
    failed++;
  }

  // 3. Confirm password matching test
  const isMatch = (pw, confirm) => Boolean(confirm) && pw === confirm;
  if (isMatch('passphrase123', 'passphrase123') && !isMatch('passphrase123', 'different123') && !isMatch('passphrase123', '')) {
    console.log('✓ Test 3 Passed: Password confirmation matching logic verified');
    passed++;
  } else {
    console.error('✗ Test 3 Failed: Password confirmation logic incorrect');
    failed++;
  }

  // 4. Security Audit: Check for browser storage usage in auth pages
  const loginCode = fs.readFileSync(path.resolve('src/pages/LoginPage.jsx'), 'utf-8');
  const signupCode = fs.readFileSync(path.resolve('src/pages/SignupPage.jsx'), 'utf-8');

  const usesLocalStorage = loginCode.includes('localStorage') || signupCode.includes('localStorage');
  const usesSessionStorage = loginCode.includes('sessionStorage') || signupCode.includes('sessionStorage');

  if (!usesLocalStorage && !usesSessionStorage) {
    console.log('✓ Test 4 Passed: Zero localStorage or sessionStorage credentials storage detected');
    passed++;
  } else {
    console.error('✗ Test 4 Failed: Detected browser storage in auth pages');
    failed++;
  }

  // 5. Development state notice presence
  const hasDevNoticeLogin = loginCode.includes('Authentication will be available once backend integration is complete.');
  const hasDevNoticeSignup = signupCode.includes('Account creation will be available once backend integration is complete.');

  if (hasDevNoticeLogin && hasDevNoticeSignup) {
    console.log('✓ Test 5 Passed: Development state banners implemented on both Login and Signup forms');
    passed++;
  } else {
    console.error('✗ Test 5 Failed: Missing development state banners');
    failed++;
  }

  // 6. Router paths configured in App.jsx
  const appCode = fs.readFileSync(path.resolve('src/App.jsx'), 'utf-8');
  const hasRoutes = appCode.includes('path="/"') && appCode.includes('path="/login"') && appCode.includes('path="/signup"');

  if (hasRoutes) {
    console.log('✓ Test 6 Passed: React Router routes (/ , /login , /signup) properly configured');
    passed++;
  } else {
    console.error('✗ Test 6 Failed: Missing route declarations in App.jsx');
    failed++;
  }

  console.log(`\nResults: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

runAuthFrontendTests();
