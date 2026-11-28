import { useEffect, useState } from 'react';
import { isCustomField } from '../../../shared/registrationForm.js';
import { readAnswers, registrationsApi } from '../../api/registrations';
import { RegistrationField } from './RegistrationFormEditor';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

const pageSize = 20;
const control = 'rounded-xl border border-brand-border bg-brand-bg px-3 py-2 text-sm text-brand-text';
const date = (value) => new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const renderValue = (value) => value === true ? 'Yes' : value === false ? 'No' : value ?? '—';
const coreColumns = [
  { key: 'fullName', label: 'Full Name' },
  { key: 'email', label: 'Email' },
  { key: 'registrationId', label: 'Registration ID' },
  { key: 'registeredAt', label: 'Registered At' },
  { key: 'status', label: 'Status' },
];

export function ParticipantSpreadsheet({ event, onSummary }) {
  const eventId = event._id;
  const fields = event.formSchema ?? [];
  const customFields = fields.filter(isCustomField);
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState('registeredAt');
  const [direction, setDirection] = useState('desc');
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selected, setSelected] = useState(new Set());
  const [panel, setPanel] = useState(null);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [format, setFormat] = useState('xlsx');
  const [scope, setScope] = useState('all');
  const query = { q, status, sort, direction };
  const refresh = () => setRevision((value) => value + 1);
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const rowIds = rows.map(({ id }) => id);
  const allOnPage = rows.length > 0 && rowIds.every((id) => selected.has(id));
  const allowEntry = !['completed', 'cancelled'].includes(event.status);

  useEffect(() => {
    const abort = new AbortController();
    let pending = false;
    setLoading(true);
    setLoadError('');
    const load = async (foreground) => {
      if (pending) return;
      pending = true;
      try {
        const { rows, total, registrationCount, hasRegistrations } = await registrationsApi.list(
          eventId, { q, status, sort, direction, page, pageSize }, abort.signal
        );
        if (abort.signal.aborted) return;
        setRows(rows);
        setTotal(total);
        setLoadError('');
        onSummary(registrationCount, hasRegistrations);
        if (page > 1 && !rows.length) setPage(Math.max(1, Math.ceil(total / pageSize)));
      } catch (error) {
        if (foreground && !abort.signal.aborted) setLoadError(error.message);
      } finally {
        pending = false;
        if (foreground && !abort.signal.aborted) setLoading(false);
      }
    };
    load(true);
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') load(false);
    }, 15000);
    return () => {
      abort.abort();
      window.clearInterval(timer);
    };
  }, [eventId, q, status, sort, direction, page, revision, onSummary]);

  const toggleSelection = (ids, include) => setSelected((current) => {
    const updated = new Set(current);
    for (const id of ids) {
      if (include) updated.add(id);
      else updated.delete(id);
    }
    return updated;
  });

  const showPanel = (next) => {
    setError('');
    setFieldErrors({});
    setPanel(next);
  };

  const runMutation = async (action, keepOpen = false) => {
    setBusy(true);
    setError('');
    setFieldErrors({});
    try {
      const result = await action();
      onSummary(result.registrationCount, true);
      setPanel(keepOpen ? { mode: 'details', row: result.participant } : null);
      refresh();
    } catch (error) {
      setError(error.message);
      setFieldErrors(Object.fromEntries((error.errors ?? []).map(({ field, message }) => [field, message])));
    } finally {
      setBusy(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    const answers = readAnswers(e.currentTarget, fields);
    if (panel.mode === 'add') runMutation(() => registrationsApi.add(eventId, answers));
    else runMutation(() => registrationsApi.change(eventId, panel.row.id, { answers }), true);
  };

  const download = async () => {
    setBusy(true);
    setError('');
    try {
      const settings = { ...query, scope, ...(scope === 'selected' ? { ids: [...selected] } : {}) };
      const blob = await registrationsApi.export(eventId, format, settings);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${event.slug}-participants.${format}`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  };

  const columns = [
    ...coreColumns,
    ...customFields.map(({ id, label }) => ({ key: `field:${id}`, label, id })),
  ];
  const changeSort = (key) => {
    setPage(1);
    setDirection(sort === key && direction === 'asc' ? 'desc' : 'asc');
    setSort(key);
  };

  return (
    <section className="min-w-0 space-y-4 rounded-3xl border border-brand-border bg-brand-surface p-4 shadow-xs sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-xl font-bold text-brand-text">Participants</h3>
          <p className="text-sm text-brand-muted">{event.registrationCount ?? 0} active / {event.capacity} capacity</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" disabled={busy} onClick={refresh}>Refresh</Button>
          <Button size="sm" disabled={busy || !allowEntry} onClick={() => showPanel({ mode: 'add' })}>Add participant</Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input className={`${control} w-full sm:w-64`} type="search" value={q} maxLength={120}
          aria-label="Search participants" placeholder="Search participants"
          onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <select className={control} aria-label="Participant status" value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="cancelled">Cancelled</option>
        </select>
        {!!selected.size && <Button variant="ghost" size="sm" onClick={() => setSelected(new Set())}>Clear {selected.size} selected</Button>}
      </div>
      <div className="flex flex-wrap items-center gap-2 border-b border-brand-border pb-4">
        <select className={control} aria-label="Export participants" value={scope} onChange={(e) => setScope(e.target.value)}>
          <option value="all">All participants</option>
          <option value="filtered">Filtered participants</option>
          <option value="selected">Selected participants ({selected.size})</option>
        </select>
        <select className={control} aria-label="Export file format" value={format} onChange={(e) => setFormat(e.target.value)}>
          <option value="xlsx">Excel (.xlsx)</option>
          <option value="csv">CSV</option>
        </select>
        <Button size="sm" variant="secondary" disabled={busy || (scope === 'selected' && !selected.size)}
          onClick={download}>Download export</Button>
      </div>
      {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}

      {panel && (
        <section aria-label={panel.mode === 'add' ? 'Add participant' : 'Participant details'}
          className="space-y-4 rounded-2xl border border-brand-border bg-brand-bg p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-bold text-brand-text">{panel.mode === 'add' ? 'Add participant' : panel.row.fullName}</h4>
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => showPanel(null)}>Close</Button>
          </div>
          {panel.mode === 'details' ? (
            <>
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                {coreColumns.slice(1).map(({ key, label }) => (
                  <div key={key}><dt className="font-semibold">{label}</dt>
                    <dd className="break-words">{key === 'registeredAt' ? date(panel.row[key]) : panel.row[key]}</dd></div>
                ))}
                {[...new Map([...customFields, ...panel.row.questions.filter(isCustomField)].map((field) => [field.id, field])).values()]
                  .map(({ id, label }) => <div key={id}><dt className="font-semibold">{label}</dt>
                    <dd className="whitespace-pre-wrap break-words">{renderValue(panel.row.answers?.[id])}</dd></div>)}
              </dl>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" disabled={busy} onClick={() => showPanel({ ...panel, mode: 'edit' })}>Edit details</Button>
                <Button size="sm" variant="secondary" disabled={busy || (!allowEntry && panel.row.status !== 'active')} onClick={() => {
                  const next = panel.row.status === 'active' ? 'cancelled' : 'active';
                  if (window.confirm(next === 'cancelled' ? 'Cancel this registration and release its capacity slot?' : 'Reactivate this registration?')) {
                    runMutation(() => registrationsApi.change(eventId, panel.row.id, { status: next }), true);
                  }
                }}>{panel.row.status === 'active' ? 'Cancel registration' : 'Reactivate registration'}</Button>
                <Button size="sm" variant="burgundy" disabled={busy} onClick={() => {
                  if (window.confirm('Remove this registration from the roster? Its history will be retained.')) {
                    runMutation(async () => {
                      const result = await registrationsApi.remove(eventId, panel.row.id);
                      toggleSelection([panel.row.id], false);
                      return result;
                    });
                  }
                }}>Remove registration</Button>
              </div>
            </>
          ) : (
            <form key={`${panel.mode}-${panel.row?.id ?? 'new'}`} onSubmit={submit} className="space-y-4 text-sm">
              <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
                {fields.map((field) => <RegistrationField key={field.id} field={field} prefix="participant"
                  value={field.id === 'fullName' || field.id === 'email' ? panel.row?.[field.id] : panel.row?.answers?.[field.id]}
                  error={fieldErrors[field.id]} />)}
              </fieldset>
              <button disabled={busy} className="rounded-full bg-[#E64B24] px-4 py-2 font-semibold text-white disabled:opacity-60">
                {busy ? 'Saving…' : panel.mode === 'add' ? 'Add registration' : 'Save changes'}
              </button>
            </form>
          )}
        </section>
      )}

      {loading ? <p role="status" className="p-4">Loading participants…</p> : loadError ? (
        <div role="alert" className="space-y-2 p-4"><p>{loadError}</p><Button size="sm" onClick={refresh}>Retry</Button></div>
      ) : !rows.length ? (
        <p className="p-5 text-brand-muted">{q || status !== 'all' ? 'No participants match these filters.' : 'No registrations yet.'}</p>
      ) : (
        <>
          <div tabIndex={0} aria-label="Participant spreadsheet" className="max-w-full overflow-x-auto rounded-xl border border-brand-border">
            <table className="min-w-full border-collapse text-left text-sm">
              <thead className="bg-brand-bg text-brand-text">
                <tr>
                  <th className="px-3 py-3"><input type="checkbox" aria-label="Select current page" checked={allOnPage}
                    onChange={(e) => toggleSelection(rowIds, e.target.checked)} /></th>
                  {columns.map(({ key, label }) => (
                    <th key={key} aria-sort={sort === key ? (direction === 'asc' ? 'ascending' : 'descending') : 'none'}
                      className="whitespace-nowrap px-3 py-3 font-semibold">
                      <button type="button" onClick={() => changeSort(key)}>{label}{sort === key ? (direction === 'asc' ? ' ↑' : ' ↓') : ''}</button>
                    </th>
                  ))}
                  <th className="px-3 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-t border-brand-border hover:bg-brand-bg">
                    <td className="px-3 py-2"><input type="checkbox" aria-label={`Select ${row.fullName}`} checked={selected.has(row.id)}
                      onChange={(e) => toggleSelection([row.id], e.target.checked)} /></td>
                    {columns.map(({ key, id }) => (
                      <td key={key} className="max-w-56 truncate px-3 py-2" title={String(renderValue(id ? row.answers?.[id] : row[key]))}>
                        {key === 'status' ? <Badge size="sm" variant={row.status === 'active' ? 'success' : 'gray'}>{row.status}</Badge>
                          : key === 'registeredAt' ? date(row[key]) : renderValue(id ? row.answers?.[id] : row[key])}
                      </td>
                    ))}
                    <td className="px-3 py-2"><Button size="sm" variant="secondary" disabled={busy}
                      onClick={() => showPanel({ mode: 'details', row })}>Details</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <p>{total} participant{total === 1 ? '' : 's'} · Page {page} of {lastPage}</p>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
              <Button variant="secondary" size="sm" disabled={page >= lastPage} onClick={() => setPage(page + 1)}>Next</Button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
