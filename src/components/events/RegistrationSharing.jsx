import { useState } from 'react';
import { registrationAvailability } from '../../../shared/registrationForm.js';
import { Button } from '../ui/Button';

function registrationLink(slug) {
  const configured = import.meta.env.VITE_PUBLIC_APP_URL;
  let base = window.location.origin;
  try {
    if (configured) {
      const url = new URL(configured);
      if (['https:', 'http:'].includes(url.protocol)) base = url.origin;
    }
  } catch {
    // An invalid build-time URL falls back to the current app.
  }
  return new URL(`/register/${encodeURIComponent(slug)}`, base);
}

export function RegistrationSharing({ event }) {
  const [qr, setQr] = useState('');
  const [feedback, setFeedback] = useState('');
  const link = registrationLink(event.slug);
  const local = /^(localhost|127\.|0\.0\.0\.0$|\[::1\]$)|\.local$/i.test(link.hostname);
  const reason = registrationAvailability(event);
  const published = event.formPublished && event.status === 'published';

  return (
    <section className="space-y-3 rounded-3xl border border-brand-border bg-brand-surface p-5 text-sm sm:p-8">
      <h3 className="text-lg font-bold text-brand-text">Share Registration</h3>
      <p className={reason ? 'text-brand-muted' : 'font-semibold text-emerald-800'}>
        {reason ? `Not accepting registrations. ${reason}` : 'Accepting registrations'}
      </p>
      <label className="block space-y-1">
        <span className="font-semibold">{local ? 'Local testing link' : 'Registration link'}</span>
        <input readOnly value={link.href} onFocus={(e) => e.currentTarget.select()}
          className="w-full rounded-xl border border-brand-border bg-brand-bg p-3" />
      </label>
      {local && <p>This URL is for testing on this device. Configure a deployed app URL before sharing externally.</p>}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={async () => {
          try {
            await navigator.clipboard.writeText(link.href);
            setFeedback('Link copied.');
          } catch {
            setFeedback('Select the URL above to copy it.');
          }
        }}>Copy link</Button>
        {published && <Button size="sm" variant="secondary" href={link.href} target="_blank" rel="noopener noreferrer">Open registration form</Button>}
        <Button size="sm" variant="secondary" href="#registration-preview">Preview form</Button>
        <Button size="sm" variant="secondary" onClick={async () => {
          if (qr) return setQr('');
          try {
            const { default: QRCode } = await import('qrcode');
            setQr(await QRCode.toDataURL(link.href, { width: 240, margin: 2 }));
          } catch {
            setFeedback('Unable to generate the QR code.');
          }
        }}>{qr ? 'Hide QR code' : 'Generate QR code'}</Button>
      </div>
      {feedback && <p role="status">{feedback}</p>}
      {qr && <img src={qr} width="240" height="240" alt="QR code for the registration link" />}
    </section>
  );
}
