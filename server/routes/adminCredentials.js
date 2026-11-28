import Certificate from '../models/Certificate.js';
import { z } from 'zod';
import { doubleCsrfProtection } from '../middleware/csrf.js';
import { certificateMetadata } from './certificates.js';
import { confirmed, endpoint } from './judging.js';
import { fail } from '../services/judging.js';

const id = z.string().regex(/^[a-f0-9]{48}$/);
const search = z.object({
  q: z.string().trim().max(120).default(''),
  status: z.enum(['valid', 'revoked']).optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
}).strict();
const revoke = confirmed.extend({ reason: z.string().trim().min(5).max(500) });
const limit = 25;

export function mountCredentialAdmin(router) {
  router.get('/credentials', endpoint(async (req, res) => {
    const { q, status, page } = search.parse(req.query);
    const filter = {};
    if (status) filter.status = status === 'valid' ? { $in: ['valid', null] } : 'revoked';
    if (q) {
      const value = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ publicId: q.toLowerCase() }, { recipientName: value }, { eventName: value }];
    }
    const rows = await Certificate.find(filter).sort({ issuedAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit + 1).lean();
    res.json({ credentials: rows.slice(0, limit).map(certificateMetadata), hasNext: rows.length > limit });
  }));

  router.get('/credentials/:publicId', endpoint(async (req, res) => {
    const credential = await Certificate.findOne({ publicId: id.parse(req.params.publicId) }).lean();
    if (!credential) fail(404, 'CREDENTIAL_NOT_FOUND', 'Credential not found.');
    res.json({
      ...certificateMetadata(credential), organizerName: credential.organizerName,
      organizerId: credential.organizerId, revokedBy: credential.revokedBy, revocationReason: credential.revocationReason,
    });
  }));

  router.post('/credentials/:publicId/revoke', doubleCsrfProtection, endpoint(async (req, res) => {
    const { reason } = revoke.parse(req.body);
    const publicId = id.parse(req.params.publicId);
    const credential = await Certificate.findOneAndUpdate({ publicId, status: { $in: ['valid', null] } }, {
      $set: { status: 'revoked', revokedAt: new Date(), revokedBy: req.user._id, revocationReason: reason },
    }, { returnDocument: 'after', runValidators: true }).lean();
    if (!credential) {
      if (await Certificate.exists({ publicId })) fail(409, 'CREDENTIAL_REVOKED', 'This credential has already been revoked.');
      fail(404, 'CREDENTIAL_NOT_FOUND', 'Credential not found.');
    }
    res.json(certificateMetadata(credential));
  }));
}
