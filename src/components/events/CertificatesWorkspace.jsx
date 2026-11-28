import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { request } from '../../api/auth';
import { post } from '../../api/judging';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui/Button';
import { field, panel, WorkflowFeedback } from './JudgingWorkspace';
import { download } from './ResultsWorkspace';

const accountPath = '/api/participant/certificates';
const date = (value) => value ? new Date(value).toLocaleDateString(undefined, { timeZone: 'UTC' }) : '';
const deliveryLabels = {
  pending: 'Queued', processing: 'Sending', provider_accepted: 'Provider accepted', failed: 'Failed',
  needs_review: 'Needs review', delivered: 'Delivered', bounced: 'Bounced',
};

function ToggleList({ title, rows, selected, update }) {
  const [search, setSearch] = useState('');
  const matching = rows.filter(({ name }) => name.toLowerCase().includes(search.toLowerCase()));
  const chosen = new Set(selected);
  return <fieldset className="space-y-2">
    <legend className="font-semibold">{title} ({selected.length} selected)</legend>
    {!rows.length ? <p>No records available.</p> : <>
      <input className={field} aria-label={'Search ' + title.toLowerCase()} placeholder="Search names" value={search} onChange={(event) => setSearch(event.target.value)} />
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => update([...new Set([...selected, ...matching.map(({ id }) => id)])])}>Select matching</Button>
        <Button variant="secondary" size="sm" onClick={() => update([])}>Clear selection</Button>
      </div>
      {!matching.length && <p>No matching names.</p>}
      <div className="grid max-h-56 gap-2 overflow-auto sm:grid-cols-2">
        {matching.slice(0, 100).map(({ id, name, rank }) => <label key={id} className="flex items-start gap-2">
          <input type="checkbox" className="mt-1" checked={chosen.has(id)} onChange={(e) => update(e.target.checked ? [...selected, id] : selected.filter((key) => key !== id))} />
          <span>{name}{rank && rank <= 3 ? ' · Rank ' + rank : ''}</span>
        </label>)}
      </div>
      {matching.length > 100 && <p>Showing 100 of {matching.length} matches. Refine your search or select all matching records.</p>}
    </>}
  </fieldset>;
}

function CertificatePreview({ event, template, busy, onDownload }) {
  const [winner, setWinner] = useState(false);
  return <div className="space-y-2">
    <label className="flex items-center gap-2"><input type="checkbox" checked={winner} onChange={(e) => setWinner(e.target.checked)} /> Preview winner layout</label>
    <div className={'space-y-2 break-words rounded-xl border-4 border-double p-6 text-center sm:p-10 ' + (winner ? 'border-amber-500 bg-amber-50' : 'border-[#E64B24] bg-brand-bg')}>
      <img src={template.logo ? 'data:image/jpeg;base64,' + template.logo : '/brand/eventflow-icon.png'} className="mx-auto h-9 max-w-full object-contain" alt="" />
      <p className="font-bold uppercase">Preview ? sample only</p>
      <p>{template.issuer}</p>
      <h4 className="font-display text-xl font-bold sm:text-3xl">{winner ? 'Certificate of Achievement' : 'Certificate of Participation'}</h4>
      <p>Presented to</p>
      <p className="text-lg font-bold">Sample Participant</p>
      <p>{winner ? template.winnerWording : template.participationWording}</p>
      <p className="font-semibold">{event.title}</p>
      <p>{winner && 'Rank 1 · '}{date(event.startDate)}</p>
      <p>{template.signatory || template.issuer}</p>
    </div>
    <Button variant="secondary" disabled={busy} onClick={() => onDownload(winner)}>Download preview PDF</Button>
  </div>;
}

export default function CertificatesWorkspace({ event }) {
  const path = '/api/events/' + event._id + '/certificates';
  const [data, setData] = useState(null);
  const [config, setConfig] = useState(null);
  const [people, setPeople] = useState([]);
  const [selected, setSelected] = useState([]);
  const [job, setJob] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const refresh = useCallback(() => request(path).then((result) => {
    setData(result);
    setConfig((previous) => previous ?? result.template);
    return result;
  }), [path]);
  useEffect(() => {
    let active = true;
    refresh().then((result) => {
      if (active) {
        const issued = new Set(result.certificates.map(({ registrationId }) => registrationId));
        setPeople(result.participants.filter(({ id }) => !issued.has(id)).slice(0, 250).map(({ id }) => id));
      }
    }).catch((error) => { if (active) setError(error.message); });
    return () => { active = false; };
  }, [refresh]);
  const sending = data?.certificates.some(({ delivery }) => ['processing', 'pending'].includes(delivery?.status));
  useEffect(() => {
    if (!sending) return;
    const timer = setInterval(() => refresh().catch((error) => setError(error.message)), 4000);
    return () => clearInterval(timer);
  }, [sending, refresh]);

  async function act(label, action, success) {
    setJob(label);
    setError('');
    setMessage('');
    try {
      const result = await action();
      const latest = await refresh();
      const issued = new Set(latest.certificates.map(({ registrationId }) => registrationId));
      setPeople((people) => people.filter((id) => !issued.has(id)));
      setMessage(typeof success === 'function' ? success(result) : success);
    } catch (error) { setError(error.message); }
    finally { setJob(''); }
  }

  const busy = Boolean(job);
  const issuedRegistrations = new Set(data?.certificates.map(({ registrationId }) => registrationId));
  const selectedCertificates = new Set(selected);
  const askEmail = (all) => {
    if (window.confirm(all ? 'Queue emails for all issued certificates?' : 'Queue emails for the selected certificates?')) {
      act('Queueing certificate emails…', () => request(path + '/email', post({ confirm: true, ...(all ? {} : { certificates: selected }) })),
        ({ queued }) => queued ? queued + ' certificate emails queued.' : 'These certificates already have delivery records.');
    }
  };

  return <section className={panel}>
    <h3 className="text-xl font-bold">Certificates</h3>
    <WorkflowFeedback error={error} message={message} />
    {job && <p role="status">{job}</p>}
    {!data && !error && <p role="status">Loading certificates…</p>}
    {data && config && <>
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        act('Saving template…', () => request(path + '/template', { method: 'PUT', body: config }), 'Template saved.');
      }}>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            ['issuer', 'Issuing organization', 120], ['signatory', 'Signatory', 120],
            ['participationWording', 'Participation wording', 320], ['winnerWording', 'Winner wording', 320],
          ].map(([key, label, maxLength]) => <label key={key} className="space-y-1">
            <span className="block">{label}</span>
            <input className={field} required={key !== 'signatory'} maxLength={maxLength} value={config[key]} onChange={(e) => setConfig({ ...config, [key]: e.target.value })} />
          </label>)}
        </div>
        <label className="block">Organization logo (JPEG, up to 42 KB and 600 ? 600 px)
          <input className={field} type="file" accept="image/jpeg" disabled={busy} onChange={(event) => {
            const file = event.target.files[0];
            if (!file) return;
            if (file.type !== 'image/jpeg' || file.size > 42000) {
              setError('Select a JPEG no larger than 42 KB.');
              event.target.value = '';
              return;
            }
            setError('');
            const reader = new FileReader();
            reader.onload = () => setConfig((previous) => ({ ...previous, logo: String(reader.result).split(',')[1] }));
            reader.onerror = () => setError('The selected logo could not be read.');
            reader.readAsDataURL(file);
          }} />
        </label>
        {config.logo && <Button variant="secondary" disabled={busy} onClick={() => setConfig({ ...config, logo: '' })}>Remove logo</Button>}
        <Button type="submit" disabled={busy}>Save template</Button>
      </form>
      <CertificatePreview event={event} template={config} busy={busy} onDownload={(winner) =>
        act('Preparing preview?', () => download(path + '/preview', 'eventflow-certificate-preview.pdf', post({ winner, template: config })), 'Preview downloaded.')} />
      <div className="space-y-2 border-t pt-4">
        <ToggleList title="Eligible participants" selected={people} update={setPeople} rows={data.participants.filter(({ id }) => !issuedRegistrations.has(id))} />
        {data.reason && <p>{data.reason}</p>}
        <p>Generation uses the saved template and locks the issued details. Select up to 250 participants per batch.</p>
        <Button disabled={busy || Boolean(data.reason) || !people.length || people.length > 250} onClick={() => {
          if (window.confirm('Issue permanent certificates to the selected participants?')) act('Generating certificate records…',
            () => request(path + '/issue', post({ confirm: true, participants: people })), ({ issued }) => issued + ' certificates issued.');
        }}>Generate certificates</Button>
      </div>
      <div className="space-y-3 border-t pt-4">
        <h4 className="font-bold">Issued certificates ({data.certificates.length})</h4>
        {!data.certificates.length && <p>No certificates issued yet.</p>}
        {data.certificates.length > 0 && <>
          <ToggleList title="Certificate recipients" selected={selected} update={setSelected} rows={data.certificates.filter(({ status }) => status !== 'revoked').map((row) => ({ ...row, id: row.publicId }))} />
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" disabled={busy} onClick={() => act('Preparing ZIP…', () => download(path + '/zip', 'eventflow-certificates.zip'), 'ZIP downloaded.')}>Download ZIP</Button>
            <Button variant="secondary" disabled={busy || !selected.length} onClick={() => askEmail(false)}>Email selected</Button>
            <Button variant="secondary" disabled={busy} onClick={() => askEmail(true)}>Email all</Button>
            <Button variant="secondary" disabled={busy || !data.certificates.some(({ delivery }) => delivery?.status === 'failed' && delivery.attempts < 5)} onClick={() => {
              if (window.confirm('Retry eligible failed certificate emails?')) act('Retrying failed deliveries…',
                () => request(path + '/retry', post({ confirm: true })), ({ retried }) => retried + ' deliveries queued for retry.');
            }}>Retry failed</Button>
            <Button variant="secondary" disabled={busy} onClick={() => act('Refreshing deliveries…', refresh, 'Delivery status updated.')}>Refresh status</Button>
          </div>
          <div className="max-h-96 space-y-2 overflow-y-auto">
            {data.certificates.filter(({ publicId }) => !selected.length || selectedCertificates.has(publicId)).slice(0, 100).map((row) =>
              <div key={row.publicId} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3">
                <div><strong>{row.name}</strong><p>{row.type}{row.rank ? ' · Rank ' + row.rank : ''} · {deliveryLabels[row.delivery?.status] ?? 'Email not queued'}</p></div>
                <Button variant="secondary" size="sm" disabled={busy} onClick={() =>
                  act('Preparing PDF…', () => download(path + '/pdf/' + row.publicId, 'certificate.pdf'), 'PDF downloaded.')}>Download PDF</Button>
              </div>)}
          </div>
          {data.certificates.length > 100 && <p>Select recipients by name to review individual delivery and downloads.</p>}
        </>}
      </div>
    </>}
  </section>;
}

export function CertificateVerificationPage() {
  const { publicId } = useParams();
  const navigate = useNavigate();
  const [lookup, setLookup] = useState(publicId ?? '');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    setData(null);
    setError('');
    setLookup(publicId ?? '');
    if (!publicId) return undefined;
    if (!/^[a-f0-9]{48}$/.test(publicId)) {
      setError('Enter a 48-character credential ID.');
      return undefined;
    }
    request('/api/certificates/verify/' + encodeURIComponent(publicId)).then((value) => { if (active) setData(value); })
      .catch((failure) => {
        if (active) setError(failure.status === 404 ? 'No credential matches this ID.' :
          failure.status >= 500 ? 'Verification is temporarily unavailable.' : failure.message);
      });
    return () => { active = false; };
  }, [publicId]);
  return <main className="mx-auto max-w-2xl p-5"><section className={panel}>
    <h1 className="text-2xl font-bold">EventFlow Verify</h1>
    <p>Digital Credential Verification</p>
    <form className="space-y-2" onSubmit={(event) => {
      event.preventDefault();
      navigate('/verify/' + encodeURIComponent(lookup.trim().toLowerCase()));
    }}>
      <label className="block">Credential ID<input className={field} value={lookup} onChange={(event) => setLookup(event.target.value)} required maxLength={48} /></label>
      <Button type="submit">Look up credential</Button>
    </form>
    <WorkflowFeedback error={error} />
    {publicId && !data && !error && <p role="status">Verifying credential?</p>}
    {data && <>
      <p role="status" className="font-semibold">{data.status === 'revoked' ? 'Revoked credential' : 'Verified issuance record ? Valid'}</p>
      <p>{data.status === 'revoked' ? 'This issuance record is retained. The credential is no longer valid.' :
        'These details match an issuance record maintained by EventFlow. The issuing organization is responsible for the underlying claims.'}</p>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-2 break-words">
        <dt>Recipient</dt><dd className="font-semibold">{data.name}</dd>
        <dt>Event</dt><dd>{data.eventName}</dd>
        <dt>Event date</dt><dd>{date(data.eventDate)}</dd>
        <dt>Certificate</dt><dd>{data.type}{data.rank && ' ? Rank ' + data.rank}</dd>
        <dt>Achievement</dt><dd>{data.achievement}</dd>
        <dt>Issuing organization</dt><dd>{data.issuer}</dd>
        <dt>Issued</dt><dd>{date(data.issuedAt)}</dd>
        <dt>Credential ID</dt><dd className="break-all">{data.publicId}</dd>
        {data.revokedAt && <><dt>Revoked</dt><dd>{date(data.revokedAt)}</dd></>}
      </dl>
    </>}
  </section></main>;
}

export function CertificateClaimPage() {
  const [[id, code]] = useState(() => window.location.hash.slice(1).split('.'));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  useEffect(() => { window.history.replaceState(window.history.state, '', window.location.pathname); }, []);
  async function claim() {
    setBusy(true);
    setError('');
    try {
      await request(accountPath + '/claim', post({ id, code }));
      navigate('/participant#certificates', { replace: true });
    } catch (error) { setError(error.message); }
    finally { setBusy(false); }
  }
  return <main className="mx-auto max-w-2xl p-5 text-brand-text"><section className={panel}>
    <h1 className="text-2xl font-bold">Claim your certificate</h1>
    <WorkflowFeedback error={error} />
    {isLoading ? <p>Checking your session…</p> : !id || !code ? <p>Open the claim link from your certificate email.</p> :
      user?.role === 'participant' ? <Button disabled={busy} onClick={claim}>Claim as {user.email}</Button> :
        <p><Link className="underline" to="/login" state={{ role: 'participant' }}>Sign in</Link> or <Link className="underline" to="/signup" state={{ role: 'participant' }}>create a participant account</Link> using the recipient email, then reopen the link from your email.</p>}
  </section></main>;
}

export function ParticipantCertificates({ certificates, error, loading }) {
  const [downloadError, setDownloadError] = useState('');
  const [busy, setBusy] = useState(false);
  async function getPdf(id) {
    setBusy(true);
    setDownloadError('');
    try { await download(accountPath + '/pdf/' + id, 'certificate.pdf'); }
    catch (error) { setDownloadError(error.message); }
    finally { setBusy(false); }
  }
  return <section id="certificates" className={panel}>
    <h3 className="text-lg font-bold">My Certificates</h3>
    <WorkflowFeedback error={error || downloadError} />
    {loading && <p role="status">Loading your certificates…</p>}
    {!loading && !error && !certificates.length && <p>No claimed certificates. Open the claim link from your certificate email to add one.</p>}
    {certificates.map((row) => <div key={row.publicId} className="space-y-2 rounded-xl border p-3">
      <strong>{row.eventName}</strong><p>{row.status === 'revoked' && 'Revoked ? '}{row.type}{row.rank && ' · Rank ' + row.rank} · {date(row.issuedAt)}</p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={busy} onClick={() => getPdf(row.publicId)}>Download PDF</Button>
        <Button size="sm" variant="secondary" to={'/verify/' + row.publicId}>Verify</Button>
        {row.resultSlug && <Button size="sm" variant="secondary" to={'/results/' + row.resultSlug}>View results</Button>}
      </div>
    </div>)}
  </section>;
}
