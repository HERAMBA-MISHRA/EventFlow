import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { judge, post } from '../api/judging';
import { Button } from '../components/ui/Button';
import { field, panel, WorkflowFeedback } from '../components/events/JudgingWorkspace';

const main = 'mx-auto max-w-5xl space-y-5 px-4 py-10 text-[#091B39]';

export function JudgeAcceptPage() {
  const [token] = useState(() => window.location.hash.slice(1));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  useEffect(() => { window.history.replaceState(window.history.state, '', window.location.pathname); }, []);
  async function accept() {
    setBusy(true);
    try {
      await judge('/accept', post({ token }));
      navigate('/judge', { replace: true });
    } catch (error) { setError(error.message); }
    finally { setBusy(false); }
  }
  return <main className={main}><section className={panel}>
    <h1 className="text-2xl font-bold">Judge invitation</h1>
    <WorkflowFeedback error={error} />
    {isLoading ? <p>Checking your session…</p> : !token ? <p>Open the invitation link from your email.</p> : user ?
      <Button disabled={busy} onClick={accept}>Accept invitation as {user.email}</Button> :
      <p><Link className="underline" to="/login">Sign in</Link> or <Link className="underline" to="/signup">create an account</Link> with the invited email, then reopen the link from your email.</p>}
  </section></main>;
}

export default function JudgePage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState('');
  const [marks, setMarks] = useState({});
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const path = '/events' + (id ? '/' + id : '');

  useEffect(() => {
    let active = true;
    setError('');
    setMessage('');
    setData(null);
    setSelected('');
    judge(path).then((value) => { if (active) setData(value); }).catch((error) => { if (active) setError(error.message); });
    return () => { active = false; };
  }, [path]);

  const evaluations = data?.evaluations ?? [];
  const active = data?.event?.roster.find(({ registrationId }) => registrationId === selected);
  const current = evaluations.find(({ registrationId }) => registrationId === selected);
  const roster = data?.event?.roster.filter(({ name }) => name.toLowerCase().includes(search.toLowerCase())) ?? [];
  const rubric = data?.event?.rubric ?? [];
  const total = rubric.reduce((sum, item) => sum + Number(marks[item.id] || 0) / item.maxScore * item.weight, 0);
  const index = roster.findIndex(({ registrationId }) => registrationId === selected);

  function select(participant) {
    const saved = evaluations.find(({ registrationId }) => registrationId === participant.registrationId);
    setSelected(participant.registrationId);
    setMarks(Object.fromEntries((saved?.marks ?? []).map(({ criterionId, value }) => [criterionId, String(value)])));
    setNotes(saved?.notes ?? '');
    setMessage('');
  }

  async function save(final, all = false) {
    if (final && !window.confirm('Submit final marks? Submitted scorecards are locked.')) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await judge(all ? path + '/submit-all' : path + '/evaluations/' + selected, all ? post({ confirm: true }) : {
        method: 'PUT', body: {
          final, notes, marks: Object.entries(marks).filter(([, value]) => value !== '').map(([criterionId, value]) => ({ criterionId, value: Number(value) })),
        },
      });
      setData(await judge(path));
      setMessage(final ? 'Marks submitted.' : 'Draft saved.');
    } catch (error) { setError(error.message); }
    finally { setBusy(false); }
  }

  return <main className={main}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h1 className="text-2xl font-bold">{data?.event?.title ?? 'Judge dashboard'}</h1>
      {id && <Link className="underline" to="/judge">Assigned events</Link>}
    </div>
    <WorkflowFeedback error={error} message={message} />
    {!data && !error && <p role="status">Loading assignments…</p>}
    {data?.events && <section className={panel}>
      {!data.events.length && <p>No assigned events. Accept a judge invitation to get started.</p>}
      {data.events.map((event) => <Link className="block rounded-xl border p-3" key={event._id} to={'/judge/events/' + event._id}>
        <strong>{event.title}</strong><p>{event.description}</p><p>{new Date(event.startDate).toLocaleDateString()}</p>
      </Link>)}
    </section>}
    {data?.event && <section className={panel}>
      <p>{data.event.description}</p>
      <p>{new Date(data.event.startDate).toLocaleDateString()} – {new Date(data.event.endDate).toLocaleDateString()}</p>
      {!data.event.startedAt ? <p>The organizer has not started judging.</p> : <>
        <p>{evaluations.filter(({ status }) => status === 'submitted').length} of {data.event.roster.length} submitted</p>
        <input className={field} aria-label="Search participants" placeholder="Search participants" value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="grid gap-2 sm:grid-cols-2">
          {roster.map((participant) => {
            const status = evaluations.find(({ registrationId }) => registrationId === participant.registrationId)?.status;
            return <Button key={participant.registrationId} disabled={busy} variant={selected === participant.registrationId ? 'primary' : 'secondary'} onClick={() => select(participant)}>
              {participant.name} · {status === 'submitted' ? 'Submitted' : status === 'draft' ? 'Draft' : 'Not scored'}
            </Button>;
          })}
        </div>
        {!roster.length && <p>No matching participants.</p>}
        <Button variant="secondary" disabled={busy || !evaluations.some(({ status }) => status === 'draft') || evaluations.length !== data.event.roster.length ||
          evaluations.some(({ marks }) => marks.length !== rubric.length)} onClick={() => save(true, true)}>Submit all saved scorecards</Button>
        <p>Save a complete scorecard for each participant before submitting all.</p>
      </>}
    </section>}
    {active && <form className={panel} onSubmit={(event) => { event.preventDefault(); save(true); }}>
      <div className="flex flex-wrap justify-between gap-2">
        <h2 className="text-lg font-bold">{active.name}</h2>
        <div className="flex gap-2">
          <Button variant="secondary" disabled={busy || index <= 0} onClick={() => select(roster[index - 1])}>Previous</Button>
          <Button variant="secondary" disabled={busy || index < 0 || index >= roster.length - 1} onClick={() => select(roster[index + 1])}>Next</Button>
        </div>
      </div>
      <fieldset className="space-y-3" disabled={busy || current?.status === 'submitted'}>
        {rubric.map((criterion) => <label className="block space-y-1" key={criterion.id}>
          <strong>{criterion.name} · {criterion.weight}% · max {criterion.maxScore}</strong>
          {criterion.description && <span className="block">{criterion.description}</span>}
          <input className={field} type="number" min={0} max={criterion.maxScore} step="any" required value={marks[criterion.id] ?? ''} onChange={(e) => setMarks({ ...marks, [criterion.id]: e.target.value })} />
        </label>)}
        <label className="block">Notes <textarea className={field} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
      </fieldset>
      <p className="font-semibold">{total.toFixed(2)} / 100</p>
      {current?.status === 'submitted' ? <p>Submitted scorecard is locked.</p> : <div className="flex flex-wrap gap-2">
        <Button variant="secondary" disabled={busy} onClick={() => save(false)}>Save draft</Button>
        <Button type="submit" disabled={busy}>Submit final marks</Button>
      </div>}
    </form>}
  </main>;
}
