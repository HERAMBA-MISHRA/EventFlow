import React, { useEffect, useState } from 'react';
import { request } from '../api/auth';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Button } from '../components/ui/Button';
import { field, panel, WorkflowFeedback } from '../components/events/JudgingWorkspace';

const path = '/api/admin/credentials';

export default function CredentialRegistryPage() {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({ q: '', status: '', page: 1 });
  const [rows, setRows] = useState(null);
  const [detail, setDetail] = useState(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [hasNext, setHasNext] = useState(false);

  useEffect(() => {
    let active = true;
    setRows(null);
    setError('');
    const params = new URLSearchParams({ q: filters.q, page: filters.page });
    if (filters.status) params.set('status', filters.status);
    request(path + '?' + params).then(({ credentials, hasNext }) => {
      if (active) { setRows(credentials); setHasNext(hasNext); }
    }).catch((failure) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, [filters]);

  async function inspect(id) {
    setBusy(true);
    setError('');
    setReason('');
    try { setDetail(await request(path + '/' + id)); }
    catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  async function revoke(event) {
    event.preventDefault();
    if (!window.confirm('Revoke this credential permanently? Its public record will show Revoked.')) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await request(path + '/' + detail.publicId + '/revoke', { method: 'POST', body: { confirm: true, reason } });
      setDetail(await request(path + '/' + detail.publicId));
      setFilters({ ...filters });
      setMessage('Credential revoked.');
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  return <DashboardLayout title="Credential Registry" subtitle="Search issuance records and manage credential revocation.">
    <div className="space-y-4">
      <WorkflowFeedback error={error} message={message} />
      <section className={panel}>
        <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => {
          event.preventDefault();
          setFilters({ ...filters, q: query, page: 1 });
        }}>
          <label className="grow">Credential ID, recipient, or event<input className={field} maxLength={120} value={query} onChange={(event) => setQuery(event.target.value)} /></label>
          <label>Status<select className={field} value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value, page: 1 })}>
            <option value="">All</option><option value="valid">Valid</option><option value="revoked">Revoked</option>
          </select></label>
          <Button type="submit">Search</Button>
        </form>
        {!rows && !error && <p role="status">Loading credentials…</p>}
        {rows?.length === 0 && <p>No matching credentials.</p>}
        {rows?.map((row) => <article key={row.publicId} className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
          <div className="min-w-0 break-words"><strong>{row.name}</strong> · {row.eventName}<p>{row.type} · {row.status} · <span className="break-all">{row.publicId}</span></p></div>
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => inspect(row.publicId)}>Details</Button>
        </article>)}
        <div className="flex items-center gap-3">
          <Button variant="secondary" disabled={!rows || filters.page === 1} onClick={() => setFilters({ ...filters, page: filters.page - 1 })}>Previous</Button>
          <span>Page {filters.page}</span>
          <Button variant="secondary" disabled={!rows || !hasNext} onClick={() => setFilters({ ...filters, page: filters.page + 1 })}>Next</Button>
        </div>
      </section>
      {detail && <section className={panel}>
        <h2 className="text-lg font-bold">Issuance details</h2>
        <p>{detail.name} · {detail.eventName} · {detail.issuer}</p>
        <p>{detail.type}{detail.rank ? ' · Rank ' + detail.rank : ''} · {detail.status}</p>
        <p>Issued {new Date(detail.issuedAt).toLocaleDateString()}</p>
        {detail.organizerName && <p>Organizer: {detail.organizerName}</p>}
        <Button variant="secondary" to={'/verify/' + detail.publicId}>Open public verification</Button>
        {detail.status === 'revoked' ? <>
          <p>Revoked {new Date(detail.revokedAt).toLocaleString()}</p>
          <p className="break-words">Reason: {detail.revocationReason}</p>
          <p className="break-all">Administrator: {detail.revokedBy}</p>
        </> : <form className="space-y-2" onSubmit={revoke}>
          <label className="block">Revocation reason<textarea className={field} required minLength={5} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} /></label>
          <Button type="submit" variant="danger" disabled={busy}>Revoke credential</Button>
        </form>}
      </section>}
    </div>
  </DashboardLayout>;
}
