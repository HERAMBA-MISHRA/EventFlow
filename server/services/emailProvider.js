const RESEND_API_URL = 'https://api.resend.com/emails';
const DEFAULT_TIMEOUT_MS = 10_000;
const EMAIL_ADDRESS_REGEX = /^[^\s@<>()[\]\\,;:\s"]+@[^\s@<>()[\]\\,;:\s"]+\.[^\s@<>()[\]\\,;:\s"]+$/;

let customTransport = null;

/**
 * Allows automated tests to inject a deterministic mock email transport.
 */
export function setEmailTransport(transportFn) {
  customTransport = typeof transportFn === 'function' ? transportFn : null;
}

export function resetEmailTransport() {
  customTransport = null;
}

export function getEmailProviderStatus() {
  if (customTransport) {
    return { configured: true, provider: 'test-mock', from: process.env.EMAIL_FROM || 'EventFlow <test@eventflow.local>' };
  }
  const hasKey = Boolean(process.env.RESEND_API_KEY?.trim());
  const from = process.env.EMAIL_FROM?.trim() || '';
  const hasFrom = EMAIL_ADDRESS_REGEX.test(extractEmailAddress(stripHeaderBreaks(from)));
  return {
    configured: hasKey && hasFrom,
    provider: 'resend',
    from: hasFrom ? stripHeaderBreaks(from) : null,
  };
}

function stripHeaderBreaks(value = '') {
  return String(value).replace(/[\r\n]+/g, ' ').trim();
}

function extractEmailAddress(fromHeader = '') {
  const match = fromHeader.match(/<([^>]+)>/);
  return (match ? match[1] : fromHeader).trim();
}

function sanitizeErrorMessage(message = 'Email delivery failed.') {
  return String(message)
    .replace(/re_[a-zA-Z0-9_]+/g, '[REDACTED_KEY]')
    .replace(/[\r\n]+/g, ' ')
    .slice(0, 400);
}

/**
 * Sends a single transactional/campaign email via Resend (or injected test transport).
 * Structured to support future attachments (e.g. certificates).
 */
export async function sendEmail({ to, subject, html, text, replyTo, attachments, idempotencyKey }) {
  const cleanTo = stripHeaderBreaks(to).toLowerCase();
  const cleanSubject = stripHeaderBreaks(subject);

  if (!EMAIL_ADDRESS_REGEX.test(cleanTo)) {
    return { ok: false, retryable: false, code: 'INVALID_RECIPIENT', error: 'Invalid recipient email address.' };
  }
  if (!cleanSubject) {
    return { ok: false, retryable: false, code: 'INVALID_SUBJECT', error: 'Email subject cannot be empty.' };
  }

  const from = stripHeaderBreaks(process.env.EMAIL_FROM || '');
  const cleanReplyTo = stripHeaderBreaks(replyTo || process.env.EMAIL_REPLY_TO || '');

  const payload = {
    from: from || 'EventFlow <noreply@eventflow.local>',
    to: [cleanTo],
    subject: cleanSubject,
    html,
    text,
    ...(cleanReplyTo && EMAIL_ADDRESS_REGEX.test(extractEmailAddress(cleanReplyTo)) ? { reply_to: cleanReplyTo } : {}),
    ...(Array.isArray(attachments) && attachments.length ? { attachments } : {}),
  };

  if (customTransport) {
    try {
      const result = await customTransport({ ...payload, idempotencyKey });
      if (result?.ok) {
        return { ok: true, messageId: result.messageId || null };
      }
      return {
        ok: false,
        retryable: Boolean(result?.retryable),
        code: result?.code || 'PROVIDER_ERROR',
        error: sanitizeErrorMessage(result?.error || 'Mock provider rejected the email.'),
      };
    } catch (error) {
      return {
        ok: false,
        retryable: true,
        code: 'PROVIDER_EXCEPTION',
        error: sanitizeErrorMessage(error?.message || 'Mock provider threw an error.'),
      };
    }
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey || !EMAIL_ADDRESS_REGEX.test(extractEmailAddress(from))) {
    return {
      ok: false,
      retryable: false,
      code: 'PROVIDER_NOT_CONFIGURED',
      error: 'Email provider requires RESEND_API_KEY and a valid EMAIL_FROM address.',
    };
  }

  try {
    const response = await fetch(RESEND_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        ...(idempotencyKey ? { 'Idempotency-Key': stripHeaderBreaks(idempotencyKey).slice(0, 128) } : {}),
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    });

    const data = await response.json().catch(() => ({}));

    if (response.ok && typeof data?.id === 'string' && data.id.trim()) {
      return {
        ok: true,
        messageId: data.id,
      };
    }
    if (response.ok) {
      return { ok: false, uncertain: true, retryable: true, code: 'PROVIDER_INVALID_RESPONSE', error: 'Provider response omitted the message ID.' };
    }

    const retryable = response.status === 429 || response.status >= 500;
    return {
      ok: false,
      retryable,
      uncertain: response.status >= 500 || response.status === 409,
      statusCode: response.status,
      code: response.status === 429 ? 'PROVIDER_RATE_LIMITED' : 'PROVIDER_REJECTED',
      error: sanitizeErrorMessage(data?.message || data?.name || `Provider returned HTTP ${response.status}.`),
    };
  } catch (error) {
    const isTimeout = error?.name === 'TimeoutError' || error?.name === 'AbortError';
    return {
      ok: false,
      retryable: true,
      uncertain: true,
      code: isTimeout ? 'PROVIDER_TIMEOUT' : 'PROVIDER_NETWORK_ERROR',
      error: sanitizeErrorMessage(isTimeout ? 'Email provider request timed out.' : 'Unable to reach email provider.'),
    };
  }
}
