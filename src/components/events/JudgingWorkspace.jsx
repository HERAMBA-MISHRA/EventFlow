import React, { useEffect, useState } from 'react';
import { judging, post } from '../../api/judging';
import { Button } from '../ui/Button';

export const field = 'w-full rounded-xl border border-[#EBE6E2] bg-[#FCFAF8] px-3 py-2 text-sm';
export const panel = 'space-y-4 rounded-3xl border border-[#EBE6E2] bg-white p-5 text-sm';

export function WorkflowFeedback({ error, message }) {
  return <>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {message && <p role="status" className="text-emerald-700">{message}</p>}
  </>;
}

export default function JudgingWorkspace({ event, onChanged }) {
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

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
      if (path === '/start' || path === '/close') await onChanged();
      setMessage(result.delivered === false ? 'Invitation saved. Email delivery failed. Retry with Resend.' : success);
      return true;
    } catch (error) {
      setError(error.message);
      return false;
    } finally { setBusy(false); }
  }

  return <section className={panel}>
    <h3 className="text-lg font-bold">Judge assignments and progress</h3>
    <WorkflowFeedback error={error} message={message} />
    {!data && !error && <p role="status">Loading judging setup…</p>}
    {data && <>
      <p>{data.submitted} of {data.assigned} evaluations submitted · {data.drafts} drafts · {data.assigned ? Math.round(data.submitted / data.assigned * 100) : 0}% complete</p>
      <p>{data.judges.length} judges · {data.judges.filter(({ acceptedAt }) => acceptedAt).length} accepted</p>
      {!data.judges.length && <p>No judges invited yet.</p>}
      {data.judges.map((person) => <article key={person.id} className="space-y-2 border-t border-[#EBE6E2] pt-3">
        <p><strong>{person.name}</strong> · {person.email} · {person.acceptedAt ? 'Accepted' : data.startedAt ? 'Closed' : new Date(person.expiresAt) <= new Date() ? 'Expired' : 'Pending'}</p>
        <p>{person.submitted} of {person.assigned} submitted · {person.drafts} drafts</p>
        {person.pending.length > 0 && <details><summary>Pending participants ({person.pending.length})</summary>{person.pending.join(', ')}</details>}
        {!data.startedAt && <div className="flex flex-wrap gap-2">
          {!person.acceptedAt && <Button size="sm" variant="secondary" disabled={busy} onClick={() => action('/invitations/' + person.id + '/resend', post(), 'Invitation resent.')}>Resend</Button>}
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => {
            if (window.confirm('Revoke this judge’s access?')) action('/invitations/' + person.id, { method: 'DELETE' }, 'Access revoked.');
          }}>Revoke</Button>
        </div>}
      </article>)}
      <Button size="sm" variant="secondary" disabled={busy} onClick={() => action('', undefined, 'Judging status refreshed.')}>Refresh judging status</Button>
      {!data.startedAt && <>
        <form className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]" onSubmit={async (submit) => {
          submit.preventDefault();
          const form = submit.currentTarget;
          if (await action('/invitations', post(Object.fromEntries(new FormData(form))), 'Invitation sent.')) form.reset();
        }}>
          <input required maxLength={120} className={field} name="name" aria-label="Judge name" placeholder="Judge name" />
          <input required className={field} type="email" name="email" aria-label="Judge email" placeholder="Judge email" />
          <Button type="submit" disabled={busy}>Invite judge</Button>
        </form>
        <p>{data.registrationClosed ? 'Registration is closed.' : 'Close registration before starting judging.'}</p>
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
        <p>Every accepted judge will evaluate every selected participant. Save a rubric with weights totaling 100% before starting.</p>
        <Button disabled={busy || !['published', 'completed'].includes(event.status) || !data.registrationClosed || !selected.length || !data.judges.some(({ acceptedAt }) => acceptedAt)} onClick={() => {
          if (window.confirm('Start judging with the saved rubric? The rubric, judge assignments, and participant roster will be locked.')) {
            action('/start', post({ confirm: true, participants: selected }), 'Judging started.');
          }
        }}>Start judging</Button>
        {!['published', 'completed'].includes(event.status) && <p>Publish the event before starting judging.</p>}
      </>}
    </>}</section>;
}
