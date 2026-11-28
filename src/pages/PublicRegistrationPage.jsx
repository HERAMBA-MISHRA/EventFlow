import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { RegistrationField } from '../components/events/RegistrationFormEditor';
import { registrationsApi, readAnswers } from '../api/registrations';

const date = (value) => new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export default function PublicRegistrationPage() {
  const { slug } = useParams();
  return <RegistrationPage key={slug} slug={slug} />;
}

function RegistrationPage({ slug }) {
  const [event, setEvent] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [issue, setIssue] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [registrationId, setRegistrationId] = useState('');
  const [emailStatus, setEmailStatus] = useState('');

  useEffect(() => {
    let current = true;
    registrationsApi.publicForm(slug).then(({ event }) => {
      if (current) setEvent(event);
    }).catch((error) => {
      if (current) setLoadError(error);
    });
    return () => { current = false; };
  }, [slug, attempt]);

  const submit = async (e) => {
    e.preventDefault();
    if (saving || !event.accepting) return;
    setIssue(null);
    setFieldErrors({});
    setSaving(true);
    try {
      const result = await registrationsApi.submit(slug, readAnswers(e.currentTarget, event.fields));
      setRegistrationId(result.registrationId);
      setEmailStatus(result.confirmationEmailStatus || '');
    } catch (error) {
      setIssue(error.message);
      setFieldErrors(Object.fromEntries((error.errors ?? []).map(({ field, message }) => [field, message])));
      if (['REGISTRATION_CLOSED', 'REGISTRATION_UNAVAILABLE', 'FORM_INVALID'].includes(error.code)) {
        setEvent((current) => ({ ...current, accepting: false, reason: error.message }));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="min-h-screen bg-brand-bg px-4 py-8 text-brand-text sm:py-14">
      <div className="mx-auto max-w-2xl space-y-4">
        <a href="/" className="inline-block text-sm font-bold text-brand-strong">EventFlow</a>
        <section className="space-y-4 rounded-3xl border border-brand-border border-t-4 border-t-[#E64B24] bg-brand-surface p-6 shadow-sm sm:p-8">
          {loadError ? (
            <>
              <h1 className="text-3xl font-bold">Registration unavailable</h1>
              <p role="alert">{loadError.status ? loadError.message : 'Unable to load this form. Check your connection and try again.'}</p>
              {loadError.status !== 404 && <button type="button" className="font-semibold underline" onClick={() => {
                setLoadError(null);
                setAttempt((value) => value + 1);
              }}>Try again</button>}
            </>
          ) : !event ? (
            <p role="status">Loading registration form…</p>
          ) : (
            <>
              <h1 className="text-3xl font-bold sm:text-4xl">{event.formDetails?.title || event.title}</h1>
              {event.formDetails?.title && event.formDetails.title !== event.title && <p className="text-lg font-medium">{event.title}</p>}
              <p className="whitespace-pre-wrap text-brand-muted">{event.description}</p>
              {event.formDetails?.description && <p className="whitespace-pre-wrap">{event.formDetails.description}</p>}
              <dl className="grid gap-3 rounded-2xl bg-brand-bg p-4 text-sm sm:grid-cols-2">
                <div><dt className="font-semibold">Schedule</dt><dd>{date(event.startDate)} – {date(event.endDate)}</dd></div>
                <div><dt className="font-semibold">Venue</dt><dd>{event.venue || (event.locationType === 'hybrid' ? 'Hybrid event · Contact the organizer for access details' : 'Online · Contact the organizer for access details')}</dd></div>
                <div><dt className="font-semibold">Registration deadline</dt><dd>{date(event.registrationDeadline)}</dd></div>
              </dl>
              {event.formDetails?.instructions && <p className="whitespace-pre-wrap font-medium">{event.formDetails.instructions}</p>}
            </>
          )}
        </section>
        {registrationId && (
          <section role="status" className="space-y-2 rounded-3xl border border-emerald-200 bg-brand-surface p-6">
            <h2 className="text-xl font-bold">You’re registered</h2>
            <p>Your registration ID is <strong className="break-all">{registrationId}</strong>.</p>
            {emailStatus === 'provider_accepted' && (
              <p className="text-sm text-emerald-800">The email provider accepted your confirmation email.</p>
            )}
          </section>
        )}
        {event && !event.accepting && !registrationId && (
          <section role="status" className="rounded-3xl border border-brand-border bg-brand-surface p-6">
            <h2 className="text-xl font-bold">Registration closed</h2>
            <p>{event.reason}</p>
          </section>
        )}
        {event?.accepting && !registrationId && (
          <form onSubmit={submit} className="space-y-5">
            <p className="text-sm text-brand-muted">* Required questions</p>
            <fieldset disabled={saving} className="space-y-3">
              {event.fields.map((field) => (
                <div key={field.id} className="rounded-2xl border border-brand-border bg-brand-surface p-5 shadow-xs">
                  <RegistrationField field={field} prefix="registration" error={fieldErrors[field.id]} />
                </div>
              ))}
            </fieldset>
            {issue && <p role="alert" className="rounded-xl bg-rose-50 p-4 text-rose-800">{issue}</p>}
            <button className="rounded-full bg-[#E64B24] px-6 py-3 font-semibold text-white disabled:opacity-60" disabled={saving}>
              {saving ? 'Registering…' : 'Submit registration'}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
