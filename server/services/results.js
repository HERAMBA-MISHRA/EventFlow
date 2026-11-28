import Evaluation from '../models/Evaluation.js';

export const scoreKey = (score) => Math.round((score + Number.EPSILON) * 100);
export function sameMembers(left, right) {
  const members = new Set(right);
  return left.length === right.length && new Set(left).size === left.length && left.every((id) => members.has(id));
}

export function rankEvaluations(roster, judges, submitted, decisions) {
  const judgeNames = new Map(judges.filter(({ acceptedAt, linkNonce }) => acceptedAt || linkNonce).map((judge) => [String(judge.accountId ?? judge._id), judge]));
  const required = [...judgeNames.values()].filter(({ revokedAt }) => !revokedAt).length;
  const byParticipant = new Map();
  for (const row of submitted) {
    const judge = judgeNames.get(String(row.judgeId));
    if (!judge || row.status !== 'submitted') continue;
    const key = String(row.registrationId);
    const entries = byParticipant.get(key) ?? [];
    entries.push({ judge: judge.name, revoked: Boolean(judge.revokedAt), total: row.total, marks: row.marks, notes: row.notes });
    byParticipant.set(key, entries);
  }
  const rows = roster.map(({ registrationId, name }) => {
    const evaluations = byParticipant.get(String(registrationId)) ?? [];
    const score = evaluations.length ? evaluations.reduce((sum, row) => sum + row.total, 0) / evaluations.length : null;
    return { registrationId: String(registrationId), name, score, completed: evaluations.length, evaluations };
  });
  const complete = rows.length > 0 && rows.every(({ evaluations }) => evaluations.length > 0 && evaluations.filter(({ revoked }) => !revoked).length === required);
  const groups = new Map();
  for (const row of rows.filter(({ score }) => score !== null)) {
    const key = scoreKey(row.score);
    const group = groups.get(key) ?? [];
    group.push(row);
    groups.set(key, group);
  }
  const ties = [];
  const ranked = [];
  for (const key of [...groups.keys()].sort((a, b) => b - a)) {
    let group = groups.get(key);
    const first = ranked.length + 1;
    const ids = group.map(({ registrationId }) => registrationId);
    const decision = decisions.find(({ scoreKey, order }) => scoreKey === key && sameMembers(order, ids));
    if (group.length > 1) {
      ties.push({ scoreKey: key, ids, rank: first, order: decision?.order, decidedAt: decision?.decidedAt });
      if (decision) {
        const byId = new Map(group.map((row) => [row.registrationId, row]));
        group = decision.order.map((id) => byId.get(id));
      }
    }
    ranked.push(...group.map((row, index) => ({
      ...row, rank: first + (decision ? index : 0), tied: group.length > 1,
    })));
  }
  ranked.push(...rows.filter(({ score }) => score === null).map((row) => ({ ...row, rank: null, tied: false })));
  return { rows: ranked, complete, requiredJudges: required, ties };
}

export async function eventRankings(event) {
  const scores = await Evaluation.find({ eventId: event.id, status: 'submitted' })
    .select('judgeId registrationId total marks notes status').lean();
  return rankEvaluations(event.judgingRoster, event.judgeInvitations, scores, event.tieDecisions);
}
