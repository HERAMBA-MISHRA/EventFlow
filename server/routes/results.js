import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import Event from '../models/Event.js';
import { doubleCsrfProtection } from '../middleware/csrf.js';
import { confirmed, endpoint, objectId, ownedEvent } from './judging.js';
import { eventRankings, sameMembers, scoreKey } from '../services/results.js';
import { csvValue } from '../services/registrationExport.js';
import { fail, publicAppUrl } from '../services/judging.js';

export const organizerResults = express.Router({ mergeParams: true });
export const publicResults = express.Router();
const resolution = z.object({ scoreKey: z.number().int().min(0).max(10000), order: z.array(objectId).min(2) }).strict();

function requireUnpublished(event, rankings) {
  if (event.publishedResults) fail(409, 'RESULTS_PUBLISHED', 'Published results are immutable.');
  if (!rankings.complete) fail(409, 'EVALUATIONS_PENDING', 'Every assigned evaluation must be submitted first.');
}

organizerResults.get('/', endpoint(async (req, res) => {
  const event = await ownedEvent(req);
  const live = await eventRankings(event);
  const snapshot = event.publishedResults;
  const byId = new Map(live.rows.map((row) => [row.registrationId, row]));
  const rows = snapshot ? snapshot.rows.map((row) => ({
    ...byId.get(String(row.registrationId)),
    ...row.toObject(),
  })) : live.rows;
  res.json({
    ...live, rows, rubric: event.rubric, publishedAt: snapshot?.publishedAt,
    publicPath: snapshot ? '/results/' + event.slug : null,
  });
}));

organizerResults.put('/tie', doubleCsrfProtection, endpoint(async (req, res) => {
  const { scoreKey: key, order } = resolution.parse(req.body);
  const event = await ownedEvent(req);
  const rankings = await eventRankings(event);
  requireUnpublished(event, rankings);
  const tie = rankings.ties.find(({ scoreKey }) => scoreKey === key);
  if (!tie || !sameMembers(order, tie.ids)) fail(400, 'INVALID_TIE', 'Order every participant in this tie exactly once.');
  event.tieDecisions = [...event.tieDecisions.filter(({ scoreKey }) => scoreKey !== key), {
    scoreKey: key, order, decidedAt: new Date(),
  }];
  await event.save();
  res.json({ ok: true });
}));

organizerResults.post('/publish', doubleCsrfProtection, endpoint(async (req, res) => {
  confirmed.parse(req.body);
  const event = await ownedEvent(req);
  const rankings = await eventRankings(event);
  requireUnpublished(event, rankings);
  if (rankings.ties.some(({ order }) => !order)) fail(409, 'TIES_UNRESOLVED', 'Resolve every tied position before publishing.');
  const publicPath = '/results/' + event.slug;
  const url = publicAppUrl(publicPath).href;
  event.publishedResults = {
    title: event.title, publishedAt: new Date(),
    rows: rankings.rows.map(({ registrationId, name, score, rank }) => ({ registrationId, name, score, rank })),
  };
  await event.save();
  res.json({ publicPath, url });
}));

organizerResults.get('/export', endpoint(async (req, res) => {
  const event = await ownedEvent(req);
  const rows = event.publishedResults?.rows ?? (await eventRankings(event)).rows;
  const csv = [
    ['Rank', 'Participant', 'Score out of 100', 'State'],
    ...rows.map(({ rank, name, score }) => [rank ?? '', name, score === null ? '' : (scoreKey(score) / 100).toFixed(2),
      event.publishedResults ? 'Published' : 'Unpublished']),
  ].map((row) => row.map(csvValue).join(',')).join('\r\n');
  res.attachment('event-results.csv').type('text/csv').send('\ufeff' + csv);
}));

publicResults.get('/:slug', rateLimit({ windowMs: 60_000, limit: 120 }), endpoint(async (req, res) => {
  const slug = z.string().regex(/^[a-z0-9_-]{1,100}$/).parse(req.params.slug);
  const event = await Event.findOne({ slug, 'publishedResults.publishedAt': { $exists: true } })
    .select('+publishedResults').lean();
  if (!event?.publishedResults) fail(404, 'RESULTS_NOT_FOUND', 'Published results were not found.');
  const { title, publishedAt, rows } = event.publishedResults;
  res.json({ title, publishedAt, rows: rows.map(({ rank, name, score }) => ({ rank, name, score: scoreKey(score) / 100 })) });
}));
