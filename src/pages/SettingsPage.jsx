import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PreferencesForm } from '../context/PreferencesContext';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Button } from '../components/ui/Button';
import { field, panel, WorkflowFeedback } from '../components/events/JudgingWorkspace';

export default function SettingsPage() {
  const { user, updateProfile, logout } = useAuth();
  const [name, setName] = useState(user.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const navigate = useNavigate();
  useEffect(() => setName(user.name), [user.name]);

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try { await updateProfile(name.trim()); setMessage('Display name saved.'); }
    catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  async function signOut() {
    setBusy(true);
    setError('');
    try { await logout(); navigate('/login', { replace: true }); }
    catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  return <DashboardLayout title="Account settings" subtitle="Manage your profile and appearance preferences.">
    <div className="grid gap-4 lg:grid-cols-2">
      <section className={panel}>
        <h2 className="text-lg font-bold">Profile</h2>
        <p className="flex items-center gap-2"><span aria-hidden="true" className="rounded-full bg-brand-bg p-3">{user.name[0]?.toUpperCase()}</span>
          <span className="min-w-0 break-all">{user.email} · <span className="capitalize">{user.role}</span></span></p>
        <form className="space-y-3" onSubmit={save}>
          <label className="block">Display name<input className={field} required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} /></label>
          <Button type="submit" disabled={busy || !name.trim() || name.trim() === user.name}>Save display name</Button>
        </form>
        <WorkflowFeedback error={error} message={message} />
        <Button variant="secondary" disabled={busy} onClick={signOut}>Log out</Button>
      </section>
      <section className={panel}><h2 className="text-lg font-bold">Preferences</h2><PreferencesForm /></section>
    </div>
  </DashboardLayout>;
}
