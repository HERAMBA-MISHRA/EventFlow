import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Button } from '../components/ui/Button';
import { request } from '../api/auth';
import { ParticipantCertificates } from '../components/events/CertificatesWorkspace';
import { panel, WorkflowFeedback } from '../components/events/JudgingWorkspace';

const date = (value) => new Date(value).toLocaleDateString();

export function RegistrationClaimPage() {
  const { user, isLoading } = useAuth();
  const [token] = useState(() => window.location.hash.slice(1));
  const [busy, setBusy] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => window.history.replaceState(window.history.state, '', window.location.pathname), []);

  async function claim() {
    setBusy(true);
    setError('');
    try {
      await request('/api/participant/registrations/claim', { method: 'POST', body: { token } });
      setClaimed(true);
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  return <main className="mx-auto max-w-xl p-6"><section className={panel}>
    <h1 className="text-2xl font-bold">Claim event registrations</h1>
    <WorkflowFeedback error={error} />
    {isLoading ? <p role="status">Checking your session…</p> : claimed ?
      <Link className="underline" to="/participant#registrations">Open your registrations</Link> :
      user?.role === 'participant' && token ?
        <Button disabled={busy} onClick={claim}>{busy ? 'Claiming…' : 'Confirm registration claim'}</Button> :
        <p><Link className="underline" to="/login" state={{ role: 'participant' }}>Sign in as a participant</Link> and reopen the link from your email.</p>}
  </section></main>;
}

export function ParticipantDashboard() {
  const { user } = useAuth();
  const { hash } = useLocation();
  const [certificates, setCertificates] = useState([]);
  const [certificateError, setCertificateError] = useState('');
  const [loadingCertificates, setLoadingCertificates] = useState(true);
  const [registrations, setRegistrations] = useState(null);
  const [registrationError, setRegistrationError] = useState('');
  const [claimError, setClaimError] = useState('');
  const [claimMessage, setClaimMessage] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    request('/api/participant/certificates').then(({ certificates }) => setCertificates(certificates))
      .catch((error) => setCertificateError(error.message)).finally(() => setLoadingCertificates(false));
    request('/api/participant/registrations').then(({ registrations }) => setRegistrations(registrations))
      .catch((error) => setRegistrationError(error.message));
  }, []);
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, registrations, loadingCertificates]);

  async function emailClaim() {
    setSending(true);
    setClaimError('');
    setClaimMessage('');
    try {
      await request('/api/participant/registrations/claim-request', { method: 'POST' });
      setClaimMessage('Check your mailbox for a link to claim registrations.');
    } catch (failure) { setClaimError(failure.message); }
    finally { setSending(false); }
  }

  const upcoming = registrations?.filter(({ event, status }) => status === 'active' &&
    !['completed', 'cancelled'].includes(event.status) && new Date(event.endDate) >= new Date());
  const results = registrations?.filter(({ result }) => result);
  const metrics = [
    ['Claimed registrations', registrations?.length],
    ['Upcoming events', upcoming?.length],
    ['Previous events', registrations?.filter(({ event }) => event.status === 'completed' || new Date(event.endDate) < new Date()).length],
    ['Available certificates', loadingCertificates || certificateError ? undefined : certificates.filter(({ status }) => status !== 'revoked').length],
    ['Published results', results?.length],
  ];

  return <DashboardLayout title="Participant Portal" subtitle={`Welcome, ${user?.name || 'Participant'}`}>
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{metrics.map(([label, value]) =>
        <section className={panel} key={label}><h2>{label}</h2><p className="text-2xl font-bold">{value ?? '—'}</p></section>)}</div>
      <section id="registrations" className={panel}>
        <h2 className="text-lg font-bold">My events</h2>
        <p>Claim guest registrations submitted with your account email.</p>
        <Button disabled={sending} onClick={emailClaim}>{sending ? 'Sending…' : 'Email me a claim link'}</Button>
        <WorkflowFeedback error={claimError || registrationError} message={claimMessage} />
        {!registrations && !registrationError && <p role="status">Loading registrations…</p>}
        {registrations?.length === 0 && <p>No claimed registrations yet.</p>}
        {registrations?.map(({ id, event, status, fullName, answers }) => <article className="space-y-2 border-t pt-3" key={id}>
          <h3 className="font-bold break-words">{event.title}</h3>
          <p>{event.type} · {date(event.startDate)} · {event.status} · Registration {status}</p>
          {event.venue && (event.locationType !== 'in-person' && /^https?:\/\//i.test(event.venue)
            ? <a className="underline" href={event.venue} target="_blank" rel="noreferrer">Open event link</a>
            : <p className="break-words">{event.venue}</p>)}
          <details><summary>Registration details</summary><p>Registered name: {fullName}</p>
            {answers.filter(({ value }) => value != null).map(({ label, value }, index) =>
              <p className="break-words" key={index}>{label}: {Array.isArray(value) ? value.join(', ') : String(value)}</p>)}
          </details>
        </article>)}
      </section>
      <section id="results" className={panel}>
        <h2 className="text-lg font-bold">My results</h2>
        {results?.length === 0 && <p>No published results yet.</p>}
        {results?.map(({ id, event, result }) => <p key={id}>
          <Link className="underline" to={'/results/' + result.slug}>{event.title}</Link>
          {' · Rank ' + result.rank + ' · ' + Number(result.score).toFixed(2) + ' / 100'}
        </p>)}
      </section>
      <ParticipantCertificates certificates={certificates} error={certificateError} loading={loadingCertificates} />
    </div>
  </DashboardLayout>;
}

export default ParticipantDashboard;
