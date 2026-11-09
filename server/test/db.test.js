import express from 'express';
import mongoose from 'mongoose';
import { connectDB, isDBConnected, getSanitizedHost, getDBStatusString } from '../config/db.js';
import healthRouter from '../routes/health.js';

async function runTests() {
  console.log('--- EventFlow MongoDB & Health Route Test Suite ---');
  let passed = 0;
  let failed = 0;

  // Test 1: Sanitizer does not leak credentials
  try {
    const sanitized = getSanitizedHost('mongodb+srv://admin:SuperSecret123@cluster0.zixjige.mongodb.net/test');
    if (!sanitized.includes('SuperSecret123') && !sanitized.includes('admin') && sanitized.includes('cluster0.zixjige.mongodb.net')) {
      console.log('✓ Test 1 Passed: Host sanitizer masks credentials safely');
      passed++;
    } else {
      console.error('✗ Test 1 Failed: Sanitizer leaked credentials:', sanitized);
      failed++;
    }
  } catch (e) {
    console.error('✗ Test 1 Error:', e.message);
    failed++;
  }

  // Test 2: Missing MONGODB_URI validation
  try {
    const originalUri = process.env.MONGODB_URI;
    delete process.env.MONGODB_URI;
    let threw = false;
    try {
      await connectDB();
    } catch (e) {
      threw = true;
      if (e.message.includes('MONGODB_URI environment variable is not defined')) {
        console.log('✓ Test 2 Passed: Missing MONGODB_URI throws descriptive error');
        passed++;
      } else {
        console.error('✗ Test 2 Failed: Unexpected error message:', e.message);
        failed++;
      }
    }
    if (!threw) {
      console.error('✗ Test 2 Failed: Did not throw on missing MONGODB_URI');
      failed++;
    }
    process.env.MONGODB_URI = originalUri;
  } catch (e) {
    console.error('✗ Test 2 Error:', e.message);
    failed++;
  }

  // Test 3: Placeholder <db_password> detection
  try {
    const originalUri = process.env.MONGODB_URI;
    process.env.MONGODB_URI = 'mongodb+srv://herambamishra8_db_user:<db_password>@cluster0.zixjige.mongodb.net/';
    let threw = false;
    try {
      await connectDB();
    } catch (e) {
      threw = true;
      if (e.message.includes('<db_password>')) {
        console.log('✓ Test 3 Passed: Placeholder <db_password> caught before network call');
        passed++;
      } else {
        console.error('✗ Test 3 Failed: Unexpected error message:', e.message);
        failed++;
      }
    }
    if (!threw) {
      console.error('✗ Test 3 Failed: Did not throw on placeholder <db_password>');
      failed++;
    }
    process.env.MONGODB_URI = originalUri;
  } catch (e) {
    console.error('✗ Test 3 Error:', e.message);
    failed++;
  }

  // Test 4: Health endpoint returns 503 when disconnected
  try {
    const app = express();
    app.use('/api/health', healthRouter);
    const testPort = 5088;
    const server = app.listen(testPort, '127.0.0.1');

    const res = await fetch(`http://127.0.0.1:${testPort}/api/health/db`);
    const data = await res.json();
    server.close();

    if (res.status === 503 && data.success === false && data.database === 'disconnected') {
      console.log('✓ Test 4 Passed: /api/health/db returns HTTP 503 when disconnected');
      passed++;
    } else {
      console.error('✗ Test 4 Failed: Expected 503 disconnected, got:', res.status, data);
      failed++;
    }
  } catch (e) {
    console.error('✗ Test 4 Error:', e.message);
    failed++;
  }

  // Test 5: Health endpoint returns 200 when connected
  try {
    const app = express();
    app.use('/api/health', healthRouter);
    const testPort = 5089;
    const server = app.listen(testPort, '127.0.0.1');

    // Temporarily mock readyState = 1
    const originalDescriptor = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });

    const res = await fetch(`http://127.0.0.1:${testPort}/api/health/db`);
    const data = await res.json();
    server.close();

    if (originalDescriptor) {
      Object.defineProperty(mongoose.connection, 'readyState', originalDescriptor);
    }

    if (res.status === 200 && data.success === true && data.database === 'connected') {
      console.log('✓ Test 5 Passed: /api/health/db returns HTTP 200 { success: true, database: "connected" }');
      passed++;
    } else {
      console.error('✗ Test 5 Failed: Expected 200 connected, got:', res.status, data);
      failed++;
    }
  } catch (e) {
    console.error('✗ Test 5 Error:', e.message);
    failed++;
  }

  console.log(`\nResults: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

runTests();

