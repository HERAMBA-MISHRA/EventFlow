import { setTimeout as wait } from 'node:timers/promises';
import nodemailer from 'nodemailer';

const RESEND_API_URL = 'https://api.resend.com/emails';
const DEFAULT_TIMEOUT_MS = 10_000;
const GMAIL_SEND_INTERVAL_MS = 3_000;
const GMAIL_COOLDOWN_MS = 5 * 60_000;
const EMAIL_ADDRESS_REGEX = /^[^\s@<>()[\]\\,;:\s"]+@[^\s@<>()[\]\\,;:\s"]+\.[^\s@<>()[\]\\,;:\s"]+$/;

let customTransport = null;
let gmailSends = Promise.resolve();
let gmailLastSentAt = 0;
let gmailCooldownUntil = 0;

export function getEmailProviderName() {
  const name = process.env.EMAIL_PROVIDER?.trim().toLowerCase() || 'resend';
  return ['gmail', 'resend', 'mailjet'].includes(name) ? name : 'unsupported';
}

export function getEmailQueueDelay() {
  return getEmailProviderName() === 'gmail' ? Math.max(0, gmailCooldownUntil - Date.now()) : 0;
}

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
  const provider = getEmailProviderName();
  const hasKey = Boolean(process.env.RESEND_API_KEY?.trim());
  const from = stripHeaderBreaks(process.env.EMAIL_FROM);
  const hasFrom = EMAIL_ADDRESS_REGEX.test(extractEmailAddress(from));
  if (provider === 'gmail') {
    const config = gmailConfig();
    return {
      provider,
      configured: Boolean(config.options),
      from: config.sender ? formatSender(config.sender) : null,
      configurationError: config.error,
      configurationWarning: config.warning,
    };
  }
  if (provider === 'mailjet') {
    const { sender, error } = mailjetConfig();
    return { provider, configured: !error, from: sender ? formatSender(sender) : null, configurationError: error };
  }
  return {
    configured: provider === 'resend' && hasKey && hasFrom,
    provider,
    from: hasFrom ? from : null,
    configurationError: provider === 'unsupported' ? 'Set EMAIL_PROVIDER to gmail, resend or mailjet.' : undefined,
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

const formatSender = ({ name, address }) => name ? `${name} <${address}>` : address;

function gmailConfig() {
  const user = process.env.GMAIL_USER?.trim();
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, '');
  const from = stripHeaderBreaks(process.env.EMAIL_FROM);
  const nameAndAddress = /^(.*?)\s*<([^<>]+)>$/.exec(from);
  const address = (nameAndAddress?.[2] || from).trim();
  const sender = user && EMAIL_ADDRESS_REGEX.test(user) ? { name: nameAndAddress?.[1] || '', address: user } : null;
  if (!sender || !pass || !EMAIL_ADDRESS_REGEX.test(address)) {
    return { sender, error: 'Gmail SMTP requires GMAIL_USER, GMAIL_APP_PASSWORD and a valid EMAIL_FROM address.' };
  }
  return {
    sender,
    warning: address.toLowerCase() === user.toLowerCase() ? undefined
      : 'Gmail uses the authenticated GMAIL_USER address because EMAIL_FROM has a different address.',
    options: {
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: { user, pass },
      tls: { rejectUnauthorized: true },
      connectionTimeout: DEFAULT_TIMEOUT_MS,
      greetingTimeout: DEFAULT_TIMEOUT_MS,
      socketTimeout: 20_000,
      dnsTimeout: DEFAULT_TIMEOUT_MS,
      disableFileAccess: true,
      disableUrlAccess: true,
    },
  };
}

function gmailFailure(error) {
  const { code, responseCode, timeoutType } = error || {};
  if ((responseCode >= 400 && responseCode < 500) ||
      (responseCode >= 500 && responseCode < 600 &&
        /(?:sending limit|quota exceeded|rate limit|too many (?:messages|emails))/i.test(error?.response || ''))) {
    return { ok: false, retryable: true, code: 'GMAIL_THROTTLED', error: 'Gmail temporarily rejected the send or reached a sending limit. Wait before retrying.' };
  }
  if (code === 'EAUTH' || code === 'ENOAUTH' || responseCode === 535 || responseCode === 534) {
    return { ok: false, retryable: false, code: 'GMAIL_AUTH_FAILED', error: 'Gmail rejected authentication. Check GMAIL_USER, the App Password and Google two-step verification.' };
  }
  if (responseCode >= 500 && responseCode < 600) {
    return { ok: false, retryable: false, code: 'GMAIL_REJECTED', error: 'Gmail rejected the message. Check the sender, recipient and message policy before retrying.' };
  }
  const beforeSmtp = ['EDNS', 'ETLS', 'EREQUIRETLS'].includes(code) ||
    ['CONNECT_TIMEOUT', 'GREETING_TIMEOUT', 'UPGRADE_TIMEOUT'].includes(timeoutType);
  const message = code === 'ETIMEDOUT' ? 'Gmail SMTP timed out.' : 'Gmail SMTP connection or send failed.';
  const uncertain = !beforeSmtp;
  return {
    ok: false, uncertain, retryable: !uncertain,
    code: code === 'ETIMEDOUT' ? 'GMAIL_TIMEOUT' : 'GMAIL_CONNECTION_ERROR',
    error: uncertain ? `${message} Acceptance is unknown. Review before sending a new message.` : message,
  };
}

export async function verifyGmailConnection() {
  const config = gmailConfig();
  if (!config.options) return { ok: false, code: 'PROVIDER_NOT_CONFIGURED', error: config.error };
  try {
    await nodemailer.createTransport(config.options).verify();
    return { ok: true };
  } catch (error) {
    const failure = gmailFailure(error);
    return { ok: false, code: failure.code };
  }
}

function sendWithGmail(payload) {
  const config = gmailConfig();
  if (!config.options) return { ok: false, retryable: false, code: 'PROVIDER_NOT_CONFIGURED', error: config.error };
  const attachments = payload.attachments?.map((attachment) => {
    const { filename, content, contentType } = attachment || {};
    if (!filename || (!Buffer.isBuffer(content) && typeof content !== 'string')) return null;
    return { filename, content, contentType, ...(typeof content === 'string' ? { encoding: 'base64' } : {}) };
  });
  if (attachments?.includes(null)) {
    return { ok: false, retryable: false, code: 'INVALID_ATTACHMENT', error: 'Provide attachment content as a Buffer or a base64 string.' };
  }
  const send = gmailSends.then(async () => {
    if (getEmailQueueDelay()) {
      return { ok: false, retryable: true, code: 'GMAIL_THROTTLED', error: 'Gmail is in a sending cooldown. Wait before retrying.' };
    }
    const delay = gmailLastSentAt + GMAIL_SEND_INTERVAL_MS - Date.now();
    if (delay > 0) await wait(delay);
    try {
      const info = await nodemailer.createTransport(config.options).sendMail({
        from: config.sender,
        to: payload.to[0],
        subject: payload.subject,
        html: payload.html,
        text: payload.text,
        replyTo: payload.reply_to && extractEmailAddress(payload.reply_to),
        attachments,
      });
      if (info?.accepted?.length === 1 && String(info.accepted[0]).toLowerCase() === payload.to[0] && info.messageId) {
        return { ok: true, messageId: info.messageId };
      }
      return { ok: false, retryable: false, uncertain: true, code: 'GMAIL_UNCERTAIN', error: 'Gmail returned no clear acceptance. Review before sending a new message.' };
    } catch (error) {
      const failure = gmailFailure(error);
      if (failure.code === 'GMAIL_THROTTLED') gmailCooldownUntil = Date.now() + GMAIL_COOLDOWN_MS;
      return failure;
    } finally {
      gmailLastSentAt = Date.now();
    }
  });
  gmailSends = send.catch(() => {});
  return send;
}

function mailbox(header) {
  const parts = /^(.*?)\s*<([^<>]+)>$/.exec(header);
  return { name: parts?.[1] || '', address: (parts?.[2] || header).trim() };
}

function mailjetConfig() {
  const key = process.env.MAILJET_API_KEY?.trim();
  const secret = process.env.MAILJET_API_SECRET?.trim();
  const sender = mailbox(stripHeaderBreaks(process.env.EMAIL_FROM));
  if (!EMAIL_ADDRESS_REGEX.test(sender.address)) {
    return { error: 'Mailjet requires a valid, verified EMAIL_FROM address.' };
  }
  if (!key || !secret) return { sender, error: 'Mailjet requires MAILJET_API_KEY and MAILJET_API_SECRET.' };
  return { sender, key, secret };
}

function mailjetAddress({ name, address }) {
  return { Email: address, ...(name ? { Name: name } : {}) };
}

function mailjetFailure(code, error, { uncertain = false, retryable = false } = {}) {
  return { ok: false, code, error, uncertain, retryable };
}

function mailjetRejection(status, errors) {
  if (status >= 500 || status === 408 || status === 409 || errors.some((entry) => entry?.StatusCode >= 500)) {
    return mailjetFailure('MAILJET_UNCERTAIN', 'Mailjet acceptance is unknown. Review before sending again.', { uncertain: true });
  }
  if (status === 401 || errors.some((entry) => entry?.StatusCode === 401)) {
    return mailjetFailure('MAILJET_AUTH_FAILED', 'Mailjet authentication failed. Check MAILJET_API_KEY and MAILJET_API_SECRET.');
  }
  if (status === 402 || errors.some((entry) => entry?.StatusCode === 402 ||
    /(?:quota|daily limit|monthly limit|sending limit|credit limit)/i.test(entry?.ErrorMessage || ''))) {
    return mailjetFailure('MAILJET_QUOTA', 'Mailjet rejected the message due to a sending limit. Check your quota before retrying.');
  }
  if (status === 429 || errors.some((entry) => entry?.StatusCode === 429)) {
    return mailjetFailure('MAILJET_RATE_LIMITED', 'Mailjet rate-limited the request. Wait before retrying.', { retryable: true });
  }
  if (status === 403 || errors.some((entry) => entry?.StatusCode === 403)) {
    return mailjetFailure('MAILJET_FORBIDDEN', 'Mailjet denied the send. Check the approved sender and API key permissions.');
  }
  return mailjetFailure('MAILJET_REJECTED', 'Mailjet rejected the message. Check the recipient, message and attachments.');
}

async function sendWithMailjet(payload) {
  const { sender, key, secret, error } = mailjetConfig();
  if (error) return mailjetFailure('PROVIDER_NOT_CONFIGURED', error);
  const attachments = [];
  for (const attachment of payload.attachments || []) {
    const { filename, content, contentType } = attachment || {};
    const base64 = Buffer.isBuffer(content) ? content.toString('base64') : content;
    if (!filename || typeof base64 !== 'string' || !base64 ||
      base64.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) {
      return mailjetFailure('INVALID_ATTACHMENT', 'Provide attachment content as a Buffer or a base64 string.');
    }
    attachments.push({ Filename: filename, ContentType: contentType || 'application/octet-stream', Base64Content: base64 });
  }
  const message = {
    From: mailjetAddress(sender),
    To: [{ Email: payload.to[0] }],
    Subject: payload.subject,
    TextPart: payload.text,
    HTMLPart: payload.html,
    ...(payload.reply_to ? { ReplyTo: mailjetAddress(mailbox(payload.reply_to)) } : {}),
    ...(attachments.length ? { Attachments: attachments } : {}),
    // Keep private claim URLs out of provider click-tracking redirects.
    TrackClicks: 'disabled',
  };
  try {
    const response = await fetch('https://api.mailjet.com/v3.1/send', {
      method: 'POST',
      redirect: 'error',
      headers: {
        Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString('base64')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ Messages: [message] }),
      signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    });
    const data = await response.json().catch(() => null);
    const result = Array.isArray(data?.Messages) && data.Messages.length === 1 ? data.Messages[0] : null;
    const errors = Array.isArray(result?.Errors) ? result.Errors : [data];
    if (!response.ok || result?.Status === 'error') return mailjetRejection(response.status, errors);
    const recipients = result?.To;
    const recipient = Array.isArray(recipients) && recipients.length === 1 ? recipients[0] : null;
    const id = typeof recipient?.MessageUUID === 'string' ? recipient.MessageUUID.trim() : '';
    if (result?.Status === 'success' && typeof recipient?.Email === 'string' && recipient.Email.toLowerCase() === payload.to[0] && id) {
      return { ok: true, messageId: id };
    }
    return mailjetFailure('MAILJET_UNCERTAIN', 'Mailjet returned no clear acceptance. Review before sending again.', { uncertain: true });
  } catch (failure) {
    const timeout = failure?.name === 'TimeoutError' || failure?.name === 'AbortError';
    return mailjetFailure(timeout ? 'MAILJET_TIMEOUT' : 'MAILJET_NETWORK_ERROR',
      'Mailjet acceptance is unknown after a request failure. Review before sending again.', { uncertain: true });
  }
}

/**
 * Sends a single transactional/campaign email via the active provider.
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
        uncertain: Boolean(result?.uncertain),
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

  const provider = getEmailProviderName();
  if (provider === 'gmail') return sendWithGmail(payload);
  if (provider === 'mailjet') return sendWithMailjet(payload);
  if (provider !== 'resend') {
    return { ok: false, retryable: false, code: 'PROVIDER_NOT_CONFIGURED', error: 'Set EMAIL_PROVIDER to gmail, resend or mailjet.' };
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
    const resendPayload = { ...payload };
    if (payload.attachments) {
      resendPayload.attachments = payload.attachments.map(({ filename, content, contentType }) => ({
        filename, content: Buffer.isBuffer(content) ? content.toString('base64') : content,
        content_type: contentType,
      }));
    }
    const response = await fetch(RESEND_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        ...(idempotencyKey ? { 'Idempotency-Key': stripHeaderBreaks(idempotencyKey).slice(0, 128) } : {}),
      },
      body: JSON.stringify(resendPayload),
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
