import React, { useEffect, useRef, useState } from 'react';
import { Settings } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { judge, post } from '../api/judging';
import { PreferencesForm } from '../context/PreferencesContext';
import { Button } from '../components/ui/Button';
import { field, panel, WorkflowFeedback } from '../components/events/JudgingWorkspace';

const main = 'mx-auto max-w-5xl space-y-5 px-4 py-10 text-brand-text';

export default function JudgePage() {
  const { hash } = useLocation();
  return <Marksheet key={hash} token={hash.slice(1)} />;
}

function Marksheet({ token }) {
  const [event, setEvent] = useState(null);
  const [rows, setRows] = useState({});
  const [selected, setSelected] = useState('');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const drafts = useRef(new Map());
  const flushing = useRef(null);

  useEffect(() => {
    if (!/^[a-f0-9]{64}$/.test(token)) {
      setError('Open the private marksheet link from your organizer.');
      return undefined;
    }
    let active = true;
    function load() {
      judge(token).then(({ event, evaluations }) => {
        if (!active) return;
        setEvent(event);
        setRows(Object.fromEntries(evaluations.map((row) => [row.registrationId, row])));
        setSelected((previous) => previous || event.roster[0]?.registrationId || '');
        setError('');
      }).catch((failure) => { if (active) setError(failure.message); });
    }
    load();
    return () => { active = false; };
  }, [token]);

  useEffect(() => {
    function protectDrafts(event) {
      if (drafts.current.size) event.preventDefault();
    }
    window.addEventListener('beforeunload', protectDrafts);
    return () => window.removeEventListener('beforeunload', protectDrafts);
  }, []);

  const roster = event?.roster ?? [];
  const rubric = event?.rubric ?? [];
  const complete = (row) => row?.status === 'submitted' || rubric.every(({ id }) => row?.marks.some(({ criterionId }) => criterionId === id));
  const incomplete = roster.filter(({ registrationId }) => !complete(rows[registrationId]));
  const submitted = roster.length > 0 && roster.every(({ registrationId }) => rows[registrationId]?.status === 'submitted');
  const matches = roster.filter(({ name }) => name.toLowerCase().includes(search.trim().toLowerCase()));
  const index = matches.findIndex(({ registrationId }) => registrationId === selected);
  const active = roster.find(({ registrationId }) => registrationId === selected);
  const current = rows[selected];
  const values = Object.fromEntries((current?.marks ?? []).map(({ criterionId, value }) => [criterionId, value]));
  const total = rubric.reduce((sum, item) => sum + (values[item.id] ?? 0) / item.maxScore * item.weight, 0);

  function saveDrafts() {
    if (flushing.current) return flushing.current;
    setSaving(true);
    flushing.current = (async () => {
      try {
        while (drafts.current.size) {
          const [id, draft] = drafts.current.entries().next().value;
          await judge(token, '/evaluations/' + id, { method: 'PUT', body: draft });
          if (drafts.current.get(id) === draft) drafts.current.delete(id);
        }
        return true;
      } catch (failure) {
        setError('Draft not saved. ' + failure.message);
        return false;
      } finally {
        flushing.current = null;
        setSaving(false);
      }
    })();
    return flushing.current;
  }

  function edit(marks, notes) {
    const draft = { marks, notes };
    setRows({ ...rows, [selected]: { ...draft, status: 'draft' } });
    drafts.current.set(selected, draft);
    setError('');
    void saveDrafts();
  }

  function score(id, value) {
    edit(Object.entries({ ...values, [id]: value }).map(([criterionId, value]) => ({ criterionId, value })), current?.notes ?? '');
  }

  function select(id) {
    setSelected(id);
    if (drafts.current.size) void saveDrafts();
  }

  async function submit() {
    if (incomplete.length) {
      setError('Complete the scores for ' + incomplete.map(({ name }) => name).slice(0, 5).join(', ') +
        (incomplete.length > 5 ? ' and ' + (incomplete.length - 5) + ' more participants.' : '.'));
      select(incomplete[0].registrationId);
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (drafts.current.size && !await saveDrafts()) return;
      await judge(token, '/submit', post({ confirm: true }));
      setRows((previous) => Object.fromEntries(Object.entries(previous).map(([id, row]) => [id, { ...row, status: 'submitted' }])));
      setMessage('Marksheet submitted successfully. Your organizer can now review your scores.');
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  return <main className={main}>
    <header className="flex items-start justify-between gap-3">
      <h1 className="text-2xl font-bold">{event?.title ?? 'Judge marksheet'}</h1>
      <details className="relative shrink-0">
        <summary aria-label="Appearance preferences" title="Appearance preferences"
          className="cursor-pointer list-none rounded-xl border border-brand-border bg-brand-surface p-2">
          <Settings size={20} aria-hidden="true" />
        </summary>
        <div className={panel + ' absolute right-0 z-10 mt-2 w-60 shadow-lg'}><PreferencesForm /></div>
      </details>
    </header>
    <WorkflowFeedback error={error} message={message} />
    {!event && !error && <p role="status">Loading marksheet…</p>}
    {event && <section className={panel}>
      <p>Judge: {event.judgeName}</p>
      <p>{event.description}</p>
      {submitted && <p role="status" className="font-semibold">Marksheet submitted. Your scores are read-only.</p>}
      {event.closed && !submitted && <p>Judging has closed. Scores are read-only.</p>}
      <>
        <p>Score each participant against every criterion, then submit the full marksheet once.</p>
        <p>{roster.length - incomplete.length} of {roster.length} participants scored</p>
        <input className={field} aria-label="Search participants" placeholder="Search participants" value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="grid max-h-64 gap-2 overflow-auto sm:grid-cols-2">
          {matches.map(({ registrationId, name }) => <Button key={registrationId} disabled={busy}
            variant={selected === registrationId ? 'primary' : 'secondary'} onClick={() => select(registrationId)}>
            {name} · {rows[registrationId]?.status === 'submitted' ? 'Submitted' : complete(rows[registrationId]) ? 'Scored' : 'Incomplete'}
          </Button>)}
        </div>
        {!matches.length && <p>No matching participants.</p>}
      </>
    </section>}
    {active && <section className={panel}>
      <div className="flex flex-wrap justify-between gap-2">
        <h2 className="text-lg font-bold">{active.name}</h2>
        <div className="flex gap-2">
          <Button variant="secondary" disabled={busy || index <= 0} onClick={() => select(matches[index - 1].registrationId)}>Previous</Button>
          <Button variant="secondary" disabled={busy || index < 0 || index >= matches.length - 1} onClick={() => select(matches[index + 1].registrationId)}>Next</Button>
        </div>
      </div>
      <fieldset className="space-y-4" disabled={busy || event.closed || current?.status === 'submitted'}>
        {rubric.map(({ id, name, weight, maxScore, description }) => <div key={id} className="space-y-1">
          <label className="block font-semibold" htmlFor={id}>{name} · {weight}%</label>
          {description && <p>{description}</p>}
          <div className="flex flex-wrap items-center gap-3">
            <input id={id} className="min-w-32 grow accent-brand-orange" type="range" min="0" max={maxScore} step="any"
              value={values[id] ?? 0} aria-valuetext={values[id] == null ? 'Not scored' : values[id] + ' out of ' + maxScore}
              onChange={(e) => score(id, Math.min(maxScore, Number(Number(e.target.value).toFixed(4))))} />
            <span>{values[id] ?? 'Not scored'} / {maxScore}</span>
            {values[id] == null && <Button variant="secondary" size="sm" onClick={() => score(id, 0)}>Assign zero</Button>}
          </div>
        </div>)}
        <label className="block">Optional remarks <textarea className={field} maxLength={2000} value={current?.notes ?? ''} onChange={(e) => edit(current?.marks ?? [], e.target.value)} /></label>
      </fieldset>
      <p className="font-semibold">{total.toFixed(2)} / 100</p>
      {!submitted && !event.closed && <p role="status">{saving ? 'Saving draft…' : drafts.current.size ? 'Draft has unsaved changes.' : current ? 'Draft saved' : 'Changes save automatically.'}</p>}
      {!saving && drafts.current.size > 0 && <Button variant="secondary" onClick={saveDrafts}>Retry draft save</Button>}
    </section>}
    {event && !event.closed && !submitted && <section className={panel}>
      <Button disabled={busy} onClick={submit}>{busy ? 'Submitting…' : 'Submit Marksheet'}</Button>
    </section>}
  </main>;
}
