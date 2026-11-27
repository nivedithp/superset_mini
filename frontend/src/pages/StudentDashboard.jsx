import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  AppHeader, Card, Label, PageLoader, Spinner, Tabs, fmtDate, fmtDateTime,
  getErrorMessage, inputCls, primaryBtn, useToast,
} from '../components/ui';

const POLL_MS = 30000;
const STATUS_STYLE = {
  Applied: 'bg-slate-100 text-slate-700 ring-slate-200',
  Shortlisted: 'bg-blue-50 text-blue-700 ring-blue-200',
  OA: 'bg-violet-50 text-violet-700 ring-violet-200',
  Interview: 'bg-amber-50 text-amber-800 ring-amber-200',
  Offered: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Rejected: 'bg-red-50 text-red-700 ring-red-200',
};

function StatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_STYLE[status]}`}>
      {status}
    </span>
  );
}

const daysLeft = (deadline) => Math.ceil((new Date(deadline) - new Date()) / 86400000);

/* ------------------------------ Drives ------------------------------ */

function DriveCard({ drive, applying, onApply }) {
  const [expanded, setExpanded] = useState(false);
  const { eligibility } = drive;
  const left = daysLeft(drive.deadline);

  return (
    <article className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-slate-900">{drive.companyName}</h3>
          <p className="text-sm text-slate-600">{drive.jobRole}{drive.location ? ` · ${drive.location}` : ''}</p>
        </div>
        <p className="whitespace-nowrap rounded-lg bg-indigo-50 px-2.5 py-1 text-sm font-semibold text-indigo-700">{drive.package} LPA</p>
      </div>

      <div className="mt-3">
        <span
          className={`inline-block rounded-lg px-2.5 py-1 text-xs font-medium ${
            eligibility.eligible ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
          }`}
        >
          {eligibility.eligible ? '✓ ' : '✕ '}{eligibility.label}
        </span>
      </div>

      <p className={`mt-3 text-sm text-slate-600 ${expanded ? '' : 'line-clamp-3'}`}>{drive.description}</p>
      {drive.description.length > 160 && (
        <button onClick={() => setExpanded((e) => !e)} className="mt-1 self-start text-xs font-medium text-indigo-600 hover:text-indigo-800">
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}

      <p className="mt-3 text-xs text-slate-500">
        Requires CGPA ≥ {drive.minCgpa} · ≤ {drive.maxBacklogs} backlogs · {drive.allowedBranches.join(', ')}
      </p>

      <div className="mt-auto flex items-center justify-between gap-3 pt-5">
        <p className={`text-xs ${drive.isOpen && left <= 2 ? 'font-medium text-amber-700' : 'text-slate-500'}`}>
          {drive.isOpen ? (left <= 0 ? 'Closes today' : `${left} day${left === 1 ? '' : 's'} left`) : 'Deadline passed'} · {fmtDate(drive.deadline)}
        </p>
        {drive.hasApplied ? (
          <StatusBadge status={drive.applicationStatus} />
        ) : (
          <button
            onClick={() => onApply(drive)}
            disabled={!drive.canApply || applying}
            title={!eligibility.eligible ? eligibility.label : !drive.isOpen ? 'Applications are closed' : undefined}
            className={primaryBtn}
          >
            {applying && <Spinner />} {applying ? 'Applying…' : 'Apply now'}
          </button>
        )}
      </div>
    </article>
  );
}

function DrivesTab({ drives, loading, applyingId, onApply }) {
  const [filter, setFilter] = useState('all');
  const filtered = useMemo(() => {
    if (filter === 'eligible') return drives.filter((d) => d.eligibility.eligible && !d.hasApplied);
    if (filter === 'applied') return drives.filter((d) => d.hasApplied);
    return drives;
  }, [drives, filter]);

  if (loading) return <PageLoader />;

  const pills = [
    { id: 'all', label: 'All drives', n: drives.length },
    { id: 'eligible', label: 'Eligible to apply', n: drives.filter((d) => d.eligibility.eligible && !d.hasApplied).length },
    { id: 'applied', label: 'Applied', n: drives.filter((d) => d.hasApplied).length },
  ];

  return (
    <div>
      <div className="mb-5 flex flex-wrap gap-2">
        {pills.map((p) => (
          <button key={p.id} onClick={() => setFilter(p.id)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${filter === p.id ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'}`}>
            {p.label} <span className="opacity-70">{p.n}</span>
          </button>
        ))}
      </div>
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center text-sm text-slate-500">
          {drives.length === 0 ? 'No active drives right now. Check back soon.' : 'Nothing matches this filter.'}
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((d) => (
            <DriveCard key={d._id} drive={d} applying={applyingId === d._id} onApply={onApply} />
          ))}
        </div>
      )}
    </div>
  );
}

/* ----------------------------- Tracker ----------------------------- */

function Stepper({ steps, currentIndex, rejected }) {
  const items = rejected ? [...steps.slice(0, currentIndex + 1), 'Rejected'] : steps;

  return (
    <ol className="flex items-start overflow-x-auto pb-1">
      {items.map((label, i) => {
        const isRejected = label === 'Rejected';
        let state = 'todo';
        if (isRejected) state = 'rejected';
        else if (rejected) state = 'done';
        else if (i < currentIndex || (label === 'Offered' && i === currentIndex)) state = 'done';
        else if (i === currentIndex) state = 'current';

        const circle = {
          done: label === 'Offered' ? 'bg-emerald-600 text-white' : 'bg-indigo-600 text-white',
          current: 'bg-white text-indigo-600 ring-2 ring-indigo-600',
          todo: 'bg-slate-100 text-slate-400',
          rejected: 'bg-red-600 text-white',
        }[state];
        const textCls = state === 'todo' ? 'text-slate-400' : state === 'rejected' ? 'text-red-700 font-medium' : 'text-slate-800 font-medium';

        return (
          <li key={label} className="flex min-w-[76px] flex-1 flex-col items-center">
            <div className="flex w-full items-center">
              <div className={`h-0.5 flex-1 ${i === 0 ? 'bg-transparent' : state === 'rejected' ? 'bg-red-300' : state === 'todo' ? 'bg-slate-200' : 'bg-indigo-600'}`} />
              <div className={`flex h-8 w-8 flex-none items-center justify-center rounded-full text-xs font-semibold ${circle}`}>
                {state === 'done' ? '✓' : state === 'rejected' ? '✕' : state === 'current' ? <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-indigo-600" /> : i + 1}
              </div>
              <div className={`h-0.5 flex-1 ${i === items.length - 1 ? 'bg-transparent' : state === 'done' ? 'bg-indigo-600' : 'bg-slate-200'}`} />
            </div>
            <span className={`mt-2 text-center text-xs ${textCls}`}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

function TrackerTab({ applications, loading }) {
  if (loading) return <PageLoader />;
  if (applications.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center text-sm text-slate-500">
        You haven't applied to any drives yet. Head to the Drives tab to get started.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {applications.map((a) => (
        <article key={a._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold text-slate-900">{a.drive?.companyName}</h3>
              <p className="text-sm text-slate-600">{a.drive?.jobRole} · {a.drive?.package} LPA</p>
            </div>
            <div className="text-right">
              <StatusBadge status={a.status} />
              <p className="mt-1 text-xs text-slate-500">Applied {fmtDate(a.appliedAt)}</p>
            </div>
          </div>

          <div className="mt-6">
            <Stepper steps={a.tracker.steps} currentIndex={a.tracker.currentIndex} rejected={a.tracker.rejected} />
          </div>

          {a.status === 'Interview' && a.interviewSlot?.startsAt && (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <p className="font-medium">Interview scheduled: {fmtDateTime(a.interviewSlot.startsAt)}
                {a.interviewSlot.endsAt && <> to {new Date(a.interviewSlot.endsAt).toLocaleTimeString([], { timeStyle: 'short' })}</>}
              </p>
              <p className="mt-0.5 text-amber-800">
                {a.interviewSlot.mode}
                {a.interviewSlot.location && (
                  <> · {/^https?:\/\//.test(a.interviewSlot.location)
                    ? <a href={a.interviewSlot.location} target="_blank" rel="noreferrer" className="font-medium underline">Join link</a>
                    : a.interviewSlot.location}</>
                )}
              </p>
            </div>
          )}
          {a.status === 'Offered' && (
            <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              <p className="font-medium">Congratulations! You received an offer{a.offerCtc ? ` of ${a.offerCtc} LPA` : ''}.</p>
            </div>
          )}
          {a.remarks && <p className="mt-4 text-sm text-slate-600"><span className="font-medium text-slate-800">Recruiter note:</span> {a.remarks}</p>}
        </article>
      ))}
    </div>
  );
}

/* ----------------------------- Profile ----------------------------- */

function LockedField({ label, value }) {
  return (
    <div>
      <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
        <svg className="h-3 w-3 text-slate-400" viewBox="0 0 20 20" fill="currentColor" aria-label="Locked">
          <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2h1a1 1 0 011 1v7a1 1 0 01-1 1H4a1 1 0 01-1-1v-7a1 1 0 011-1h1zm2 0h6V7a3 3 0 00-6 0v2z" clipRule="evenodd" />
        </svg>
      </p>
      <p className="mt-1 rounded-lg bg-slate-50 px-3 py-2 text-sm font-medium text-slate-900 ring-1 ring-slate-200">{value ?? '—'}</p>
    </div>
  );
}

function ProfileTab({ user, refreshUser, notify }) {
  const p = user.profile || {};
  const [resumeUrl, setResumeUrl] = useState(p.resumeUrl || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    let valid = false;
    try { valid = /^https?:$/.test(new URL(resumeUrl.trim()).protocol); } catch { valid = false; }
    if (!valid) return setError('Enter a valid link starting with https://');
    setSaving(true);
    try {
      await api.patch('/student/profile', { resumeUrl: resumeUrl.trim() });
      await refreshUser();
      notify('success', 'Resume link updated');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <Card title="Academic record" subtitle="Verified by the TPO. Contact the placement cell to correct anything here." className="lg:col-span-3">
        <div className="grid gap-4 sm:grid-cols-2">
          <LockedField label="Name" value={user.name} />
          <LockedField label="Roll number" value={p.rollNumber} />
          <LockedField label="Email" value={user.email} />
          <LockedField label="Department" value={p.department} />
          <LockedField label="CGPA" value={p.cgpa?.toFixed ? p.cgpa.toFixed(2) : p.cgpa} />
          <LockedField label="Active backlogs" value={p.activeBacklogs} />
        </div>
      </Card>

      <Card title="Resume" subtitle="Recruiters see this link next to your application." className="lg:col-span-2">
        <form onSubmit={save} noValidate className="space-y-3">
          <div>
            <Label htmlFor="resumeUrl">Resume URL</Label>
            <input id="resumeUrl" value={resumeUrl} onChange={(e) => { setResumeUrl(e.target.value); setError(''); }}
              placeholder="https://drive.google.com/…" className={inputCls} />
            {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
          </div>
          <button type="submit" disabled={saving} className={primaryBtn}>{saving && <Spinner />} Save link</button>
        </form>
      </Card>
    </div>
  );
}

/* ------------------------------ Page ------------------------------ */

export default function StudentDashboard() {
  const { user, logout, refreshUser } = useAuth();
  const { notify, toastNode } = useToast();

  const [tab, setTab] = useState('drives');
  const [drives, setDrives] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [applyingId, setApplyingId] = useState(null);

  const load = useCallback(async (silent = false) => {
    try {
      const [d, a] = await Promise.all([api.get('/student/drives'), api.get('/student/applications')]);
      setDrives(d.data.drives);
      setApplications(a.data.applications);
    } catch (err) {
      if (!silent) notify('error', getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => { load(); }, [load]);

  // Keep the tracker live: refresh quietly while the tab is visible.
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') load(true);
    }, POLL_MS);
    return () => clearInterval(id);
  }, [load]);

  const apply = async (drive) => {
    setApplyingId(drive._id);
    try {
      const { data } = await api.post(`/student/drives/${drive._id}/apply`);
      notify('success', data.message || `Applied to ${drive.companyName}`);
      await load(true);
    } catch (err) {
      notify('error', getErrorMessage(err));
      await load(true); // eligibility or deadline may have changed
    } finally {
      setApplyingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <AppHeader title="Student Portal" subtitle={user?.profile?.rollNumber} user={user} onLogout={logout} />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Hi, {user?.name?.split(' ')[0]}</h1>
        <p className="mt-1 mb-6 text-sm text-slate-600">Find drives you qualify for and follow every application in one place.</p>
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'drives', label: 'Drives', count: drives.length },
            { id: 'tracker', label: 'My applications', count: applications.length },
            { id: 'profile', label: 'Profile' },
          ]}
        />
        <div className="mt-6">
          {tab === 'drives' && <DrivesTab drives={drives} loading={loading} applyingId={applyingId} onApply={apply} />}
          {tab === 'tracker' && <TrackerTab applications={applications} loading={loading} />}
          {tab === 'profile' && user && <ProfileTab user={user} refreshUser={refreshUser} notify={notify} />}
        </div>
      </main>
      {toastNode}
    </div>
  );
}
