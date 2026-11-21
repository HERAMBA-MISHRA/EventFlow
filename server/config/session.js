import session from 'express-session';
import MongoStore from 'connect-mongo';

const SESSION_SECRET = process.env.SESSION_SECRET || 'eventflow_fallback_session_secret_change_in_production_32chars';
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const DB_NAME = process.env.MONGODB_DB_NAME || 'eventflow';

/**
 * Creates and configures the Express session middleware.
 * Backed by MongoDB for robust, multi-instance session management.
 *
 * @param {Object} [customOptions={}] - Optional override options (e.g. for testing)
 * @returns {import('express').RequestHandler}
 */
export const createSessionMiddleware = (customOptions = {}) => {
  let store = customOptions.store;

  if (!store && process.env.MONGODB_URI && !process.env.MONGODB_URI.includes('<db_password>')) {
    store = MongoStore.create({
      mongoUrl: process.env.MONGODB_URI,
      dbName: DB_NAME,
      collectionName: 'sessions',
      ttl: 24 * 60 * 60, // 1 day in seconds
      autoRemove: 'native',
      touchAfter: 24 * 3600, // Lazy session update every 24h unless session data changed
    });
  }

  const sessionConfig = {
    name: 'eventflow.sid', // Custom session cookie name obscuring framework
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false, // Do not store unauthenticated/empty sessions
    rolling: true, // Reset cookie maxAge on every request to support idle timeout
    store,
    cookie: {
      httpOnly: true, // Prevents client-side script access (mitigating XSS)
      secure: IS_PRODUCTION, // HTTPS-only in production
      sameSite: 'lax', // Protects against CSRF while allowing friendly navigations
      maxAge: 24 * 60 * 60 * 1000, // 24 hours in milliseconds
      path: '/',
    },
    ...customOptions,
  };

  return session(sessionConfig);
};

export default createSessionMiddleware;

