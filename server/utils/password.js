import argon2 from 'argon2';

/**
 * Argon2id configuration aligned with OWASP Password Storage guidelines.
 * Type: Argon2id (resistant against both GPU side-channel and tradeoff attacks)
 * Memory Cost: 19456 KiB (~19 MiB)
 * Time Cost: 2 iterations
 * Parallelism: 1 thread
 */
export const ARGON2_CONFIG = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
};

/**
 * Hashes a plaintext password using Argon2id.
 * Validates password constraints (12 - 128 characters) and does not silently trim spaces.
 *
 * @param {string} password - The raw password string.
 * @returns {Promise<string>} - The resulting Argon2id hash string.
 */
export const hashPassword = async (password) => {
  if (typeof password !== 'string') {
    throw new Error('Password must be a string.');
  }

  if (password.length < 12 || password.length > 128) {
    throw new Error('Password must be between 12 and 128 characters.');
  }

  return argon2.hash(password, ARGON2_CONFIG);
};

/**
 * Verifies a plaintext password against an Argon2id hash.
 * Safely handles invalid hashes or mismatched inputs without throwing unhandled exceptions.
 *
 * @param {string} hash - The stored Argon2id hash.
 * @param {string} password - The plaintext password to verify.
 * @returns {Promise<boolean>} - True if match, false otherwise.
 */
export const verifyPassword = async (hash, password) => {
  if (!hash || typeof hash !== 'string' || !password || typeof password !== 'string') {
    return false;
  }

  try {
    return await argon2.verify(hash, password);
  } catch (error) {
    // If hash format is invalid or corrupted, fail closed safely
    return false;
  }
};

export default {
  ARGON2_CONFIG,
  hashPassword,
  verifyPassword,
};

