import React, { useEffect, useRef, useState } from 'react';
import { judging, post } from '../../api/judging';
import { Button } from '../ui/Button';

export const field = 'w-full rounded-xl border border-brand-border bg-brand-bg px-3 py-2 text-sm';
export const panel = 'space-y-4 rounded-3xl border border-brand-border bg-brand-surface p-5 text-sm';

export function WorkflowFeedback({ error, message }) {
  return <>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {message && <p role="status" className="text-emerald-700">{message}</p>}
  </>;
}

export default function JudgingWorkspace({ event, onChanged, onResults, rubricSaved, children }) {
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [sharedLink, setSharedLink] = useState(null);
  const [marksheet, setMarksheet] = useState(null);
  const marksheetDetail = useRef(null);

  useEffect(() => {
    if (marksheet) marksheetDetail.current?.focus();
  }, [marksheet]);

  useEffect(() => {
    let active = true;
    judging(event._id).then((result) => {
      if (active) {
        setData(result);
        setSelected(result.participants.map(({ id }) => id));
      }
    }).catch((error) => { if (active) setError(error.message); });
    return () => { active = false; };
  }, [event._id]);

  async function action(path, options, success) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = await judging(event._id, path, options);
      setData(options ? await judging(event._id) : result);
      if (result.url) setSharedLink({ id: result.id, url: result.url });
      if (result.url || path === '/close') await onChanged();
      setMessage(success);
      return true;
    } catch (error) {
      setError(error.message);
      return false;
    } finally { setBusy(false); }
  }

  async function viewMarksheet(person) {
    setBusy(true);
    setError('');
    try {
      const result = await judging(event._id, '/marksheets/' + person.id);
      setMarksheet({ ...result, name: person.name });
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  function marksheetPayload(details) {
    if (data.startedAt) return details;
    const problem = !['published', 'completed'].includes(event.status) ? 'Publish the event first.' :
      !data.registrationClosed ? 'Close registration first.' :
      !rubricSaved ? 'Save the evaluation rubric first.' :
      !selected.length ? 'Select at least one eligible participant.' : '';
    if (problem) {
      setMessage('');
      setError(problem);
      return null;
    }
    return { ...details, participants: selected };
  }

  const status = (person) => person.revokedAt ? 'Disabled' : person.submittedAll ? 'Submitted' :
    person.drafts || person.submitted ? 'In Progress' : 'Pending';

  return <div className="space-y-5">
    <section className={panel}>
      <h3 className="text-lg font-bold">Judging setup</h3>
      <WorkflowFeedback error={!data ? error : ''} />
      {children}
      {!data && !error && <p role="status">Loading judging setup...</p>}
      {data && <>
        <p>{data.startedAt ? 'The rubric and roster are locked for all judges.' :
          rubricSaved ? 'Rubric changes are saved. The first marksheet locks the rubric and selected roster.' :
          'The rubric has unsaved changes.'}</p>
      {!data.startedAt && !data.closed && <>
        <p>{data.registrationClosed ? 'Registration is closed.' : 'Close registration before creating a marksheet.'}</p>
        {!data.registrationClosed && <Button variant="secondary" disabled={busy} onClick={() => {
          if (window.confirm('Close registration for this event?')) action('/close', post({ confirm: true }), 'Registration closed.');
        }}>Close registration</Button>}
        <fieldset className="space-y-2">
          <legend className="font-semibold">Eligible participants ({selected.length} selected)</legend>
          {!data.participants.length && <p>No active registrations.</p>}
          <div className="grid max-h-64 gap-2 overflow-y-auto sm:grid-cols-2">
            {data.participants.map(({ id, name }) => <label key={id} className="flex gap-2">
              <input type="checkbox" checked={selected.includes(id)} onChange={(e) => setSelected(e.target.checked ? [...selected, id] : selected.filter((value) => value !== id))} />{name}
            </label>)}
          </div>
        </fieldset>
        </>}
      </>}
    </section>
    {data && <>
    <section className={panel}>
      <h3 className="text-lg font-bold">Private marksheets</h3>
      <WorkflowFeedback error={error} message={message} />
      {!data.closed && <form className="grid gap-2 sm:grid-cols-[1fr_auto]" onSubmit={async (submit) => {
          submit.preventDefault();
          const form = submit.currentTarget;
          const payload = marksheetPayload(Object.fromEntries(new FormData(form)));
          if (payload && await action('/marksheets', post(payload), 'Private link ready. Copy it before leaving this page.')) form.reset();
        }}>
          <input required maxLength={120} className={field} name="name" aria-label="Judge name" placeholder="Judge name" />
          <Button type="submit" disabled={busy}>Generate marksheet link</Button>
        </form>}
      {!data.judges.length && <p>No marksheets yet.</p>}
      {data.judges.map((person) => <article key={person.id} className="space-y-2 border-t border-brand-border pt-3">
        <p><strong>{person.name}</strong> &middot; {status(person)}</p>
        {person.revokedAt && person.submittedAll && <p>Link disabled</p>}
        <div className="flex flex-wrap gap-2">
          {person.submitted > 0 && <Button size="sm" variant="secondary" disabled={busy} onClick={() => viewMarksheet(person)}>View submitted marksheet</Button>}
          {!data.closed && <Button size="sm" variant="secondary" disabled={busy} onClick={() => {
            const payload = marksheetPayload({});
            if (payload && window.confirm('Generate a new link? The previous link will stop working.')) {
              action('/marksheets/' + person.id + '/link', post(payload), 'New private link ready. The old link is disabled.');
            }
          }}>Replace link</Button>}
          {!person.revokedAt && <Button size="sm" variant="secondary" disabled={busy} onClick={() => {
            if (window.confirm('Disable this private marksheet link?')) action('/marksheets/' + person.id, { method: 'DELETE' }, 'Marksheet link disabled.');
          }}>Disable link</Button>}
        </div>
        {sharedLink?.id === person.id && !person.revokedAt && <div className="space-y-2">
          <label className="block">Private marksheet link
            <input className={field} readOnly value={sharedLink.url} onFocus={(event) => event.target.select()} />
          </label>
          <Button size="sm" variant="secondary" onClick={async () => {
            try {
              await navigator.clipboard.writeText(sharedLink.url);
              setMessage('Private marksheet link copied.');
            } catch { setMessage('Select the private marksheet URL above to copy it.'); }
          }}>Copy Link</Button>
          <Button size="sm" href={sharedLink.url} target="_blank" rel="noopener noreferrer">Open Marksheet</Button>
        </div>}

      </article>)}
      <Button size="sm" variant="secondary" disabled={busy} onClick={() => action('', undefined, 'Judging status refreshed.')}>Refresh judging status</Button>
    </section>
    <section className={panel}>
      <h3 className="text-lg font-bold">Judging progress and results</h3>
      <p>{data.participantCount} assigned participants / {data.judges.length} judges</p>
      <p>{['Pending', 'In Progress', 'Submitted', 'Disabled'].map((label) =>
        label + ': ' + data.judges.filter((person) => status(person) === label).length).join(' / ')}</p>
      <p>{data.submitted} of {data.assigned} evaluations submitted</p>
      {data.judges.length > 0 && <ul className="space-y-1">
        {data.judges.map((person) => <li key={person.id}>
          <strong>{person.name}</strong> &middot; {person.submitted} of {person.assigned} submitted &middot; {person.drafts} drafts
        </li>)}
      </ul>}
        {marksheet && <section tabIndex={-1} ref={marksheetDetail} className="space-y-3 rounded-xl border border-brand-border p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-bold">{marksheet.name}: submitted scores</h4>
            <Button size="sm" variant="secondary" onClick={() => setMarksheet(null)}>Hide marksheet</Button>
          </div>
          {marksheet.evaluations.map((row) => <details key={row.registrationId}>
            <summary>{row.name} &middot; {row.total.toFixed(2)} / 100</summary>
            <ul className="ml-4 list-disc">{marksheet.rubric.map(({ id, name, maxScore }) =>
              <li key={id}>{name}: {row.marks.find(({ criterionId }) => criterionId === id)?.value ?? 'Not scored'} / {maxScore}</li>)}</ul>
            <p className="whitespace-pre-wrap break-words">{row.notes || 'No remarks.'}</p>
          </details>)}
        </section>}
      <Button variant="secondary" onClick={onResults}>Rankings and result publication</Button>
    </section>
    </>}
  </div>;
}
