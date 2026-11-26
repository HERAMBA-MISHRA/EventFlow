import { randomUUID } from 'node:crypto';
import { RegistrationError } from './registrations.js';

export function fail(status, code, message) {
  throw new RegistrationError(status, code, message);
}

export function prepareRubric(criteria, confirm = false) {
  const result = criteria.map(({ id, name, description, maxScore, weight }, order) => ({
    id: id ?? randomUUID(), name, description, maxScore, weight, order,
  }));
  if (new Set(result.map(({ id }) => id)).size !== result.length) {
    fail(400, 'INVALID_RUBRIC', 'Criterion identifiers must be unique.');
  }
  if (confirm && (!result.length || result.some(({ weight, maxScore, name }) =>
    !name || !Number.isFinite(maxScore) || maxScore <= 0 || !Number.isFinite(weight) ||
    weight < 0 || weight > 100 || Math.abs(weight * 100 - Math.round(weight * 100)) > 1e-8) ||
    result.reduce((sum, { weight }) => sum + Math.round(weight * 100), 0) !== 10000)) {
    fail(409, 'INVALID_RUBRIC', 'Confirm a rubric with positive maximum marks and weights totaling 100% (up to two decimals).');
  }
  return result;
}

export function calculateScore(rubric, marks, final) {
  const criteria = new Map(rubric.map((criterion) => [criterion.id, criterion]));
  const seen = new Set();
  let total = 0;
  for (const { criterionId, value } of marks) {
    const criterion = criteria.get(criterionId);
    if (!criterion || seen.has(criterionId) || !Number.isFinite(value) || value < 0 || value > criterion.maxScore) {
      fail(400, 'INVALID_MARKS', 'Enter one valid mark within the maximum for each scored criterion.');
    }
    seen.add(criterionId);
    total += value / criterion.maxScore * criterion.weight;
  }
  if (final && seen.size !== criteria.size) fail(400, 'INCOMPLETE_MARKS', 'Complete every criterion before submitting.');
  return Math.min(100, total);
}

export function publicAppUrl(path) {
  const origin = process.env.PUBLIC_APP_URL;
  let url;
  try { url = new URL(origin || (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:5173')); }
  catch { fail(503, 'PUBLIC_URL_REQUIRED', 'Configure PUBLIC_APP_URL before sharing links.'); }
  if (url.username || url.password || !['http:', 'https:'].includes(url.protocol) ||
      (process.env.NODE_ENV === 'production' && url.protocol !== 'https:')) {
    fail(503, 'PUBLIC_URL_REQUIRED', 'Configure a valid public application origin.');
  }
  return new URL(path, url.origin);
}
