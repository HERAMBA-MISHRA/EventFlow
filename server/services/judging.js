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
  if (confirm) {
    if (!result.length || result.some(({ name, maxScore }) => !name || !Number.isFinite(maxScore) || maxScore <= 0)) {
      fail(409, 'INVALID_RUBRIC', 'Save at least one named criterion with positive maximum marks.');
    }
    const entered = result.map(({ weight }) => weight).filter((weight) => weight != null);
    if (entered.some((weight) => !Number.isFinite(weight) || weight < 0 || weight > 100)) {
      fail(409, 'INVALID_RUBRIC', 'Enter weights from zero to 100, or leave them blank.');
    }
    const defaultWeight = entered.length ? entered.reduce((sum, weight) => sum + weight, 0) / entered.length : 1;
    const weights = result.map(({ weight }) => weight ?? defaultWeight);
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    if (total <= 0) fail(409, 'INVALID_RUBRIC', 'Enter at least one positive weight, or leave weights blank for equal weighting.');
    const shares = weights.map((weight) => weight / total * 10000);
    const units = shares.map(Math.floor);
    const byRemainder = shares.map((_, index) => index)
      .sort((a, b) => (shares[b] - units[b]) - (shares[a] - units[a]));
    const remaining = 10000 - units.reduce((sum, value) => sum + value, 0);
    for (const index of byRemainder.slice(0, remaining)) units[index]++;
    const largest = units.indexOf(Math.max(...units));
    for (const [index, value] of units.entries()) {
      if (!value && weights[index] > 0) { units[index] = 1; units[largest]--; }
    }
    result.forEach((criterion, index) => { criterion.weight = units[index] / 100; });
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
  if (url.username || url.password || url.pathname !== '/' || url.search || url.hash || !['http:', 'https:'].includes(url.protocol) ||
      (process.env.NODE_ENV === 'production' && (url.protocol !== 'https:' ||
        /^(localhost|.*\.localhost|127\.|0\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[)|\.local$|\.code\.run$/i.test(url.hostname) || !url.hostname.includes('.')))) {
    fail(503, 'PUBLIC_URL_REQUIRED', 'Configure a valid public application origin.');
  }
  return new URL(path, url.origin);
}
