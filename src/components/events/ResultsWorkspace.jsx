import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { request } from '../../api/auth';
import { post } from '../../api/judging';
import { Button } from '../ui/Button';
import { field, panel, WorkflowFeedback } from './JudgingWorkspace';

export async function download(path, name, options = {}) {
  const blob = await request(path, { ...options, responseType: 'blob' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function TieEditor({ tie, names, busy, save }) {
  const [positions, setPositions] = useState(tie.order ?? tie.ids.map(() => ''));
  return <div className="space-y-2 border-t pt-3">
    <p>Tied at {(tie.scoreKey / 100).toFixed(2)} · {tie.decidedAt ? 'Order saved' : 'Order required'}</p>
    {positions.map((id, index) => <label key={index} className="grid gap-1 sm:grid-cols-[6rem_1fr] sm:items-center">
      Rank {tie.rank + index}
      <select className={field} value={id} onChange={(e) => setPositions(positions.map((value, i) => i === index ? e.target.value : value))}>
        <option value="">Select participant</option>
        {tie.ids.map((id) => <option key={id} value={id}>{names.get(id)}</option>)}
      </select>
    </label>)}
    <Button size="sm" disabled={busy || positions.includes('') || new Set(positions).size !== positions.length} onClick={() => save(tie.scoreKey, positions)}>Save tie order</Button>
  </div>;
}

const showScore = (score) => score == null ? '—' : (Math.round((score + Number.EPSILON) * 100) / 100).toFixed(2);

function RankRows({ rows, required, rubric }) {
  return <div className="space-y-2">
    {rows.map((row, index) => <article key={row.registrationId ?? index} className={'rounded-xl border p-3 ' + (row.rank && row.rank <= 3 ? 'border-amber-300 bg-amber-50' : 'border-brand-border')}>
      <div className="flex flex-wrap justify-between gap-2">
        <strong>{row.rank ? '#' + row.rank + ' · ' : ''}{row.name}</strong>
        <span>{showScore(row.score)} / 100 {row.tied && '· Tie'}</span>
      </div>
      {required !== undefined && <p>{row.completed} of {required} submitted · {row.completed === required ? 'Complete' : 'Pending'}</p>}
      {row.evaluations?.length > 0 && <details>
        <summary>Judge score breakdown</summary>
        {row.evaluations.map((entry, i) => <div key={i} className="space-y-1 border-t py-2">
          <p><strong>{entry.judge}</strong> · {showScore(entry.total)} / 100</p>
          {entry.marks.map(({ criterionId, value }) => {
            const criterion = rubric.find(({ id }) => id === criterionId);
            return <p key={criterionId}>{criterion?.name} · {value} / {criterion?.maxScore}</p>;
          })}
          {entry.notes && <p className="whitespace-pre-wrap">{entry.notes}</p>}
        </div>)}
      </details>}
    </article>)}
  </div>;
}

export default function ResultsWorkspace({ event }) {
  const path = '/api/events/' + event._id + '/results';
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(() => request(path).then(setData), [path]);
  useEffect(() => { refresh().catch((error) => setError(error.message)); }, [refresh]);
  async function act(action, success) {
    setBusy(true);
    setError('');
    setMessage('');
    try { await action(); await refresh(); setMessage(success); }
    catch (error) { setError(error.message); }
    finally { setBusy(false); }
  }
  return <section className={panel}>
    <h3 className="text-xl font-bold">Results &amp; Rankings</h3>
    <WorkflowFeedback error={error} message={message} />
    {!data && !error && <p>Loading rankings…</p>}
    {data && <>
      <p>{data.publishedAt ? 'Published final rankings' : data.complete ? 'Final scores · publication pending' : 'Provisional rankings · awaiting finalized scorecards'}</p>
      {!data.rows.length && <p>Rankings will appear once the first marksheet is created.</p>}
      <RankRows rows={data.rows} rubric={data.rubric} required={data.requiredJudges} />
      {!data.publishedAt && data.complete && data.ties.map((tie) => <TieEditor key={tie.scoreKey} tie={tie}
        names={new Map(data.rows.map(({ registrationId, name }) => [registrationId, name]))} busy={busy}
        save={(scoreKey, order) => act(() => request(path + '/tie', { method: 'PUT', body: { scoreKey, order } }), 'Tie order saved.')} />)}
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" disabled={busy || !data.rows.length} onClick={() => act(() => download(path + '/export', 'event-results.csv'), 'CSV downloaded.')}>Download CSV</Button>
        <Button variant="secondary" disabled={busy} onClick={() => act(refresh, 'Rankings refreshed.')}>Refresh</Button>
        {data.publicPath ? <Button to={data.publicPath}>Open public results</Button> :
          <Button disabled={busy || !data.complete || data.ties.some(({ order }) => !order)} onClick={() => {
            if (window.confirm('Publish these final results publicly? The rankings will be permanently locked.')) act(() => request(path + '/publish', post({ confirm: true })), 'Results published.');
          }}>Publish results</Button>}
      </div>
      {data.publicPath ? <label className="block">Shareable results URL
        <input readOnly className={field} value={new URL(data.publicPath, import.meta.env.VITE_PUBLIC_APP_URL || window.location.origin).href} onFocus={(e) => e.target.select()} />
      </label> : <p>Publication requires every scorecard to be submitted and every tie resolved. Ties use the score rounded to two decimals.</p>}
    </>}
  </section>;
}

export function PublicResultsPage() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    setData(null);
    setError('');
    request('/api/results/' + encodeURIComponent(slug)).then(setData).catch((error) => setError(error.message));
  }, [slug]);
  return <main className="mx-auto max-w-3xl p-5 text-brand-text"><section className={panel}>
    <h1 className="text-2xl font-bold">{data?.title ?? 'Event results'}</h1>
    <WorkflowFeedback error={error} />
    {!data && !error && <p>Loading published results…</p>}
    {data && <><p>Published {new Date(data.publishedAt).toLocaleDateString()}</p><RankRows rows={data.rows} /></>}
  </section></main>;
}
