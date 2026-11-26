export const EMAIL_PLACEHOLDERS = [
  { key: 'participantName', label: 'Participant Name', sample: 'Aarav Sharma' },
  { key: 'participantEmail', label: 'Participant Email', sample: 'aarav.sharma@example.edu' },
  { key: 'eventName', label: 'Event Name', sample: 'HackPulse 2026' },
  { key: 'eventDate', label: 'Event Date', sample: 'Dec 2, 2026' },
  { key: 'eventTime', label: 'Event Time', sample: '10:00 AM' },
  { key: 'eventVenue', label: 'Event Venue', sample: 'Main Auditorium' },
  { key: 'organizerName', label: 'Organizer Name', sample: 'EventFlow Organizing Team' },
  { key: 'registrationId', label: 'Registration ID', sample: 'EF-SAMPLE-1042' },
];

export const VALID_PLACEHOLDER_KEYS = new Set(EMAIL_PLACEHOLDERS.map((p) => p.key));

export const EMAIL_TEMPLATE_TYPES = {
  registration_confirmation: 'Registration Confirmation',
  event_reminder: 'Event Reminder',
  general_announcement: 'General Announcement',
  registration_cancellation: 'Registration Cancellation',
  results_announcement: 'Results Announcement',
};

export const DEFAULT_EMAIL_TEMPLATES = [
  {
    type: 'registration_confirmation',
    name: 'Registration Confirmation',
    subject: 'Registration Confirmed: {{eventName}}',
    body: [
      'Hi {{participantName}},',
      '',
      'Your registration for {{eventName}} is confirmed.',
      '',
      'Registration ID: {{registrationId}}',
      'Date: {{eventDate}} at {{eventTime}}',
      'Venue: {{eventVenue}}',
      '',
      'Please keep your Registration ID handy for check-in.',
      '',
      'Best regards,',
      '{{organizerName}}',
    ].join('\n'),
    isDefault: true,
  },
  {
    type: 'event_reminder',
    name: 'Event Reminder',
    subject: 'Reminder: {{eventName}} is coming up on {{eventDate}}',
    body: [
      'Hi {{participantName}},',
      '',
      'This is a friendly reminder that {{eventName}} begins on {{eventDate}} at {{eventTime}}.',
      'Venue: {{eventVenue}}',
      'Your Registration ID: {{registrationId}}',
      '',
      'We look forward to seeing you there!',
      '',
      'Best regards,',
      '{{organizerName}}',
    ].join('\n'),
    isDefault: true,
  },
  {
    type: 'general_announcement',
    name: 'General Announcement',
    subject: 'Update regarding {{eventName}}',
    body: [
      'Hi {{participantName}},',
      '',
      'We have an important update regarding {{eventName}} ({{eventDate}} at {{eventTime}}).',
      '',
      '[Write your announcement details here]',
      '',
      'Best regards,',
      '{{organizerName}}',
    ].join('\n'),
    isDefault: true,
  },
  {
    type: 'registration_cancellation',
    name: 'Registration Cancellation',
    subject: 'Registration Cancelled: {{eventName}}',
    body: [
      'Hi {{participantName}},',
      '',
      'Your registration ({{registrationId}}) for {{eventName}} has been cancelled.',
      'If you believe this was a mistake, please reply to this email or contact {{organizerName}}.',
      '',
      'Regards,',
      '{{organizerName}}',
    ].join('\n'),
    isDefault: true,
  },
  {
    type: 'results_announcement',
    name: 'Results Announcement',
    subject: 'Results Announced for {{eventName}}',
    body: [
      'Hi {{participantName}},',
      '',
      'Thank you for participating in {{eventName}}!',
      'The official results and rankings are now available. Check the event portal for details.',
      '',
      'Best regards,',
      '{{organizerName}}',
    ].join('\n'),
    isDefault: true,
  },
];

const PLACEHOLDER_TOKEN_REGEX = /\{\{\s*([^}]+?)\s*\}\}/g;
const UNSAFE_HTML_REGEX = /<\s*(script|iframe|object|embed|style|link|meta|form)\b|on[a-z]+\s*=|javascript\s*:/i;

export function findUnknownPlaceholders(text = '') {
  const unknown = new Set();
  const str = String(text);
  let match;
  PLACEHOLDER_TOKEN_REGEX.lastIndex = 0;
  while ((match = PLACEHOLDER_TOKEN_REGEX.exec(str)) !== null) {
    const token = match[1].trim();
    if (!VALID_PLACEHOLDER_KEYS.has(token)) {
      unknown.add(token);
    }
  }
  return [...unknown];
}

export function hasUnsafeTemplateContent(text = '') {
  return UNSAFE_HTML_REGEX.test(String(text));
}

export function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function interpolateTemplateText(template = '', values = {}) {
  return String(template).replace(PLACEHOLDER_TOKEN_REGEX, (full, rawKey) => {
    const key = rawKey.trim();
    if (!VALID_PLACEHOLDER_KEYS.has(key)) return full;
    return values[key] !== undefined && values[key] !== null ? String(values[key]) : '';
  });
}

export function renderEmailContent({ subject, body, values }) {
  const renderedSubject = interpolateTemplateText(subject, values).replace(/[\r\n]+/g, ' ').trim();
  const renderedText = interpolateTemplateText(body, values);

  const safeParagraphs = renderedText
    .split(/\r?\n\r?\n/)
    .map((para) => `<p style="margin:0 0 14px;line-height:1.6;color:#1f2937;">${escapeHtml(para).replace(/\r?\n/g, '<br/>')}</p>`)
    .join('');

  const renderedHtml = [
    '<!doctype html><html><body style="margin:0;padding:24px;background:#FCFAF8;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;">',
    '<div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #EBE6E2;border-radius:16px;padding:28px;">',
    safeParagraphs,
    '</div></body></html>',
  ].join('');

  return {
    subject: renderedSubject,
    text: renderedText,
    html: renderedHtml,
  };
}

export function buildPlaceholderValues({ event, registration, organizerName }) {
  const start = event?.startDate ? new Date(event.startDate) : null;
  const validStart = start && Number.isFinite(start.getTime());
  const eventDate = validStart
    ? start.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : 'TBD';
  const eventTime = validStart
    ? start.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    : 'TBD';

  const venue = event?.locationType === 'virtual'
    ? 'Online Event'
    : (event?.venueOrLink || 'TBD');

  return {
    participantName: registration?.fullName || 'Participant',
    participantEmail: registration?.email || '',
    eventName: event?.title || 'EventFlow Event',
    eventDate,
    eventTime,
    eventVenue: venue,
    organizerName: organizerName || 'Event Organizer',
    registrationId: registration?.registrationId || 'N/A',
  };
}

export function getSamplePlaceholderValues(event, organizerName) {
  const base = buildPlaceholderValues({ event, registration: null, organizerName });
  return {
    ...base,
    participantName: EMAIL_PLACEHOLDERS.find((p) => p.key === 'participantName').sample,
    participantEmail: EMAIL_PLACEHOLDERS.find((p) => p.key === 'participantEmail').sample,
    registrationId: EMAIL_PLACEHOLDERS.find((p) => p.key === 'registrationId').sample,
  };
}
