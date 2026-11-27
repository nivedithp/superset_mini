import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

/* ----------------------------- constants ----------------------------- */

// Mirrors the backend pipeline rules (applicationService.TRANSITIONS)
const TRANSITIONS = {
  Applied: ['Shortlisted', 'Rejected'],
  Shortlisted: ['OA', 'Interview', 'Rejected'],
  OA: ['Interview', 'Rejected'],
  Interview: ['Interview', 'Offered', 'Rejected'], // Interview -> Interview = reschedule
  Offered: [],
  Rejected: [],
};
const FILTERS = ['All', 'Applied', 'Shortlisted', 'OA', 'Interview', 'Offered', 'Rejected'];
const STATUS_LABEL = { OA: 'Online Assessment', Interview: 'Interview' };
const STATUS_STYLE = {
  Applied: 'bg-slate-100 text-slate-700 ring-slate-200',
  Shortlisted: 'bg-blue-50 text-blue-700 ring-blue-200',
  OA: 'bg-violet-50 text-violet-700 ring-violet-200',
  Interview: 'bg-amber-50 text-amber-800 ring-amber-200',
  Offered: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Rejected: 'bg-red-50 text-red-700 ring-red-200',
};

const getErrorMessage = (err) =>
  err?.response?.data?.errors?.[0]?.message ||
  err?.response?.data?.message ||
  (err?.request && !err?.response ? 'Unable to reach the server.' : err?.message) ||
  'Something went wrong.';

const fmtDateTime = (d) =>
  d ? new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '—';
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString([], { dateStyle: 'medium' }) : '—');
const nowLocalInput = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);

/* ----------------------------- small pieces ----------------------------- */

function StatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_STYLE[status]}`}>
      {status}
    </span>
  );
}

function Spinner({ className = 'h-4 w-4' }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25" />
      <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="opacity-75" />
    </svg>
  );
}

function Toast({ toast, onClose }) {
  if (!toast) return null;
  const styles = {
    success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    warning: 'border-amber-200 bg-amber-50 text-amber-800',
    error: 'border-red-200 bg-red-50 text-red-800',
  };
  return (
    <div role="status" className={`fixed bottom-5 right-5 z-50 flex max-w-sm items-start gap-3 rounded-lg border px-4 py-3 text-sm shadow-lg ${styles[toast.type]}`}>
      <span className="flex-1">{toast.message}</span>
      <button onClick={onClose} className="font-bold opacity-60 hover:opacity-100" aria-label="Dismiss">×</button>
    </div>
  );
}

function Modal({ title, subtitle, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-900/50 p-4 sm:items-center" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
      >
        <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
        {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}

const inputCls =
  'block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200';

function InterviewModal({ count, reschedule, submitting, onSubmit, onClose }) {
  const [startsAt, setStartsAt] = useState('');
  const [minutes, setMinutes] = useState(30);
  const [mode, setMode] = useState('Online');
  const [location, setLocation] = useState('');
  const [err, setErr] = useState('');

  const submit = (e) => {
    e.preventDefault();
    if (!startsAt) return setErr('Choose a start date and time');
    const date = new Date(startsAt);
    if (Number.isNaN(date.getTime()) || date <= new Date()) return setErr('Start time must be in the future');
    if (!minutes || minutes < 5 || minutes > 480) return setErr('Slot length must be between 5 and 480 minutes');
    onSubmit({ startsAt: date.toISOString(), minutes: Number(minutes), mode, location: location.trim() });
  };

  return (
    <Modal
      title={reschedule ? 'Reschedule interview' : count > 1 ? `Schedule ${count} interviews` : 'Schedule interview'}
      subtitle={count > 1 ? 'Back-to-back slots are allocated in the order shown in the table.' : undefined}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">{count > 1 ? 'First slot starts at' : 'Starts at'}</label>
          <input type="datetime-local" min={nowLocalInput()} value={startsAt} onChange={(e) => { setStartsAt(e.target.value); setErr(''); }} className={inputCls} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">{count > 1 ? 'Slot length (min)' : 'Duration (min)'}</label>
            <input type="number" min="5" max="480" value={minutes} onChange={(e) => setMinutes(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Mode</label>
            <select value={mode} onChange={(e) => setMode(e.target.value)} className={inputCls}>
              <option>Online</option>
              <option>Onsite</option>
            </select>
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">{mode === 'Online' ? 'Meeting link' : 'Room / venue'}</label>
          <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder={mode === 'Online' ? 'https://meet.example.com/…' : 'Seminar Hall B'} className={inputCls} />
        </div>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">Cancel</button>
          <button type="submit" disabled={submitting} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-70">
            {submitting && <Spinner />} {reschedule ? 'Reschedule' : 'Confirm'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function OfferModal({ count, defaultCtc, submitting, onSubmit, onClose }) {
  const [ctc, setCtc] = useState(String(defaultCtc ?? ''));
  const [err, setErr] = useState('');

  const submit = (e) => {
    e.preventDefault();
    const value = parseFloat(ctc);
    if (!value || value <= 0) return setErr('Enter a CTC greater than 0');
    onSubmit({ offerCtc: value });
  };

  return (
    <Modal title={count > 1 ? `Roll out ${count} offers` : 'Roll out offer'} subtitle="This is final. Offered candidates cannot be moved again." onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">Offered CTC (LPA)</label>
          <input type="number" step="0.1" min="0" value={ctc} onChange={(e) => { setCtc(e.target.value); setErr(''); }} className={inputCls} />
          {err && <p className="mt-1.5 text-sm text-red-600">{err}</p>}
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">Cancel</button>
          <button type="submit" disabled={submitting} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-70">
            {submitting && <Spinner />} Send offer
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------ dashboard ------------------------------ */

export default function RecruiterDashboard() {
  const { user, logout } = useAuth();

  const [drives, setDrives] = useState([]);
  const [drivesLoading, setDrivesLoading] = useState(true);
  const [driveId, setDriveId] = useState(null);

  const [applicants, setApplicants] = useState([]);
  const [applicantsLoading, setApplicantsLoading] = useState(false);
  const [filter, setFilter] = useState('All');
  const [selected, setSelected] = useState(() => new Set());

  const [modal, setModal] = useState(null); // { type: 'interview' | 'offer', ids: [], reschedule?: bool }
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  const notify = useCallback((type, message) => {
    clearTimeout(toastTimer.current);
    setToast({ type, message });
    toastTimer.current = setTimeout(() => setToast(null), 5000);
  }, []);
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const loadDrives = useCallback(async () => {
    try {
      const { data } = await api.get('/recruiter/drives');
      setDrives(data.drives);
      setDriveId((current) => current || (data.drives[0] ? data.drives[0]._id : null));
    } catch (err) {
      notify('error', getErrorMessage(err));
    } finally {
      setDrivesLoading(false);
    }
  }, [notify]);

  const loadApplicants = useCallback(async () => {
    if (!driveId) return;
    setApplicantsLoading(true);
    try {
      const { data } = await api.get(`/recruiter/drives/${driveId}/applicants`, {
        params: filter === 'All' ? {} : { status: filter },
      });
      setApplicants(data.applicants);
    } catch (err) {
      notify('error', getErrorMessage(err));
      setApplicants([]);
    } finally {
      setApplicantsLoading(false);
    }
  }, [driveId, filter, notify]);

  useEffect(() => { loadDrives(); }, [loadDrives]);
  useEffect(() => { setSelected(new Set()); loadApplicants(); }, [loadApplicants]);

  const drive = useMemo(() => drives.find((d) => d._id === driveId), [drives, driveId]);
  const pipeline = drive?.pipeline || {};
  const totalApplicants = Object.values(pipeline).reduce((s, n) => s + n, 0);

  const actionable = useMemo(() => applicants.filter((a) => TRANSITIONS[a.status].length), [applicants]);
  const selectedApplicants = useMemo(() => applicants.filter((a) => selected.has(a._id)), [applicants, selected]);
  const bulkOptions = useMemo(() => {
    if (!selectedApplicants.length) return [];
    return TRANSITIONS[selectedApplicants[0].status].filter((s) =>
      selectedApplicants.every((a) => TRANSITIONS[a.status].includes(s))
    );
  }, [selectedApplicants]);

  /* ---- updates ---- */
  const runUpdate = async (ids, status, extra = {}) => {
    setSubmitting(true);
    try {
      if (ids.length === 1) {
        const body = { status };
        if (status === 'Interview') {
          body.interviewSlot = { startsAt: extra.startsAt, durationMinutes: extra.minutes, mode: extra.mode, location: extra.location };
        }
        if (status === 'Offered') body.offerCtc = extra.offerCtc;
        await api.patch(`/recruiter/applications/${ids[0]}/status`, body);
        notify('success', `Candidate moved to ${status}`);
      } else {
        const body = { applicationIds: ids, status };
        if (status === 'Interview') {
          body.interview = { startsAt: extra.startsAt, slotMinutes: extra.minutes, mode: extra.mode, location: extra.location };
        }
        if (status === 'Offered') body.offerCtc = extra.offerCtc;
        const { data } = await api.patch(`/recruiter/drives/${driveId}/applications/bulk-status`, body);
        notify(data.failed.length ? 'warning' : 'success', data.message);
      }
      setModal(null);
      setSelected(new Set());
      await Promise.all([loadApplicants(), loadDrives()]);
    } catch (err) {
      notify('error', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const requestChange = (ids, status, reschedule = false) => {
    if (status === 'Interview') return setModal({ type: 'interview', ids, reschedule });
    if (status === 'Offered') return setModal({ type: 'offer', ids });
    if (status === 'Rejected') {
      const msg = ids.length > 1 ? `Reject ${ids.length} candidates? This cannot be undone.` : 'Reject this candidate? This cannot be undone.';
      if (!window.confirm(msg)) return;
    }
    return runUpdate(ids, status);
  };

  const toggleOne = (id) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  const allSelected = actionable.length > 0 && actionable.every((a) => selected.has(a._id));
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(actionable.map((a) => a._id)));

  /* ---- render ---- */
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 font-bold text-white">P</div>
            <div>
              <p className="text-sm font-semibold leading-tight text-slate-900">Recruiter Console</p>
              <p className="text-xs text-slate-500">{user?.company || 'Company'}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden text-sm text-slate-600 sm:block">{user?.name}</span>
            <button onClick={logout} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Your drives</h1>
        <p className="mt-1 text-sm text-slate-600">Review eligible applicants and move them through the hiring pipeline.</p>

        {drivesLoading ? (
          <div className="mt-8 flex justify-center py-20 text-indigo-600"><Spinner className="h-7 w-7" /></div>
        ) : drives.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white py-20 text-center">
            <p className="font-medium text-slate-900">No drives assigned yet</p>
            <p className="mt-1 text-sm text-slate-500">Ask your TPO to assign a drive to your account.</p>
          </div>
        ) : (
          <>
            {/* Drive selector */}
            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {drives.map((d) => {
                const open = d.isActive && new Date(d.deadline) >= new Date();
                const active = d._id === driveId;
                const count = Object.values(d.pipeline || {}).reduce((s, n) => s + n, 0);
                return (
                  <button
                    key={d._id}
                    onClick={() => { setDriveId(d._id); setFilter('All'); }}
                    className={`rounded-2xl border bg-white p-5 text-left shadow-sm transition hover:shadow-md ${active ? 'border-indigo-500 ring-2 ring-indigo-200' : 'border-slate-200'}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-slate-900">{d.companyName}</p>
                        <p className="text-sm text-slate-600">{d.jobRole}</p>
                      </div>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${open ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                        {open ? 'Open' : 'Closed'}
                      </span>
                    </div>
                    <dl className="mt-4 grid grid-cols-3 gap-2 text-xs">
                      <div><dt className="text-slate-500">CTC</dt><dd className="font-medium text-slate-900">{d.package} LPA</dd></div>
                      <div><dt className="text-slate-500">Deadline</dt><dd className="font-medium text-slate-900">{fmtDate(d.deadline)}</dd></div>
                      <div><dt className="text-slate-500">Applicants</dt><dd className="font-medium text-slate-900">{count}</dd></div>
                    </dl>
                    <p className="mt-3 text-xs text-slate-500">
                      CGPA ≥ {d.minCgpa} · ≤ {d.maxBacklogs} backlogs · {d.allowedBranches.join(', ')}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Applicants */}
            <section className="mt-8 rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-200 px-5 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-slate-900">{drive?.companyName} · Applicants</h2>
                    <p className="text-sm text-slate-500">{totalApplicants} eligible candidate{totalApplicants === 1 ? '' : 's'} applied</p>
                  </div>
                  {selected.size > 0 && (
                    <div className="flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2">
                      <span className="text-sm font-medium text-indigo-800">{selected.size} selected</span>
                      {bulkOptions.length ? (
                        <select
                          value=""
                          onChange={(e) => e.target.value && requestChange([...selected], e.target.value)}
                          className="rounded-md border border-indigo-200 bg-white px-2 py-1 text-sm text-slate-800"
                        >
                          <option value="">Move to…</option>
                          {bulkOptions.map((s) => (
                            <option key={s} value={s}>{s === 'Interview' ? 'Schedule interview' : STATUS_LABEL[s] || s}</option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-xs text-indigo-700">Selected candidates share no common next step</span>
                      )}
                      <button onClick={() => setSelected(new Set())} className="text-sm text-indigo-700 hover:underline">Clear</button>
                    </div>
                  )}
                </div>
                <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1">
                  {FILTERS.map((f) => {
                    const n = f === 'All' ? totalApplicants : pipeline[f] || 0;
                    return (
                      <button
                        key={f}
                        onClick={() => setFilter(f)}
                        className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition ${filter === f ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                      >
                        {f} <span className="opacity-70">{n}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="w-10 px-4 py-3">
                        <input type="checkbox" checked={allSelected} onChange={toggleAll} disabled={!actionable.length} aria-label="Select all" className="h-4 w-4 rounded border-slate-300 text-indigo-600" />
                      </th>
                      <th className="px-4 py-3">Candidate</th>
                      <th className="px-4 py-3">Dept</th>
                      <th className="px-4 py-3">CGPA</th>
                      <th className="px-4 py-3">Backlogs</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Interview slot</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {applicantsLoading ? (
                      <tr><td colSpan={8} className="py-16 text-center text-indigo-600"><Spinner className="mx-auto h-6 w-6" /></td></tr>
                    ) : applicants.length === 0 ? (
                      <tr><td colSpan={8} className="py-16 text-center text-slate-500">{filter === 'All' ? 'No applicants yet.' : `No candidates in “${filter}”.`}</td></tr>
                    ) : (
                      applicants.map((a) => {
                        const options = TRANSITIONS[a.status];
                        const p = a.student?.profile || {};
                        return (
                          <tr key={a._id} className={selected.has(a._id) ? 'bg-indigo-50/50' : 'hover:bg-slate-50'}>
                            <td className="px-4 py-3">
                              <input type="checkbox" checked={selected.has(a._id)} disabled={!options.length} onChange={() => toggleOne(a._id)} aria-label={`Select ${a.student?.name}`} className="h-4 w-4 rounded border-slate-300 text-indigo-600 disabled:opacity-40" />
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-medium text-slate-900">{a.student?.name}</p>
                              <p className="text-xs text-slate-500">{p.rollNumber} · {a.student?.email}</p>
                              {p.resumeUrl && (
                                <a href={p.resumeUrl} target="_blank" rel="noreferrer" className="text-xs font-medium text-indigo-600 hover:underline">View resume</a>
                              )}
                            </td>
                            <td className="px-4 py-3 text-slate-700">{p.department}</td>
                            <td className="px-4 py-3 font-medium text-slate-900">{p.cgpa?.toFixed ? p.cgpa.toFixed(2) : p.cgpa}</td>
                            <td className="px-4 py-3 text-slate-700">{p.activeBacklogs}</td>
                            <td className="px-4 py-3">
                              <StatusBadge status={a.status} />
                              {a.status === 'Offered' && a.offerCtc && <p className="mt-1 text-xs text-emerald-700">{a.offerCtc} LPA</p>}
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-600">
                              {a.interviewSlot?.startsAt ? (
                                <>
                                  <p className="font-medium text-slate-800">{fmtDateTime(a.interviewSlot.startsAt)}</p>
                                  <p>{a.interviewSlot.mode}{a.interviewSlot.location ? ` · ${a.interviewSlot.location}` : ''}</p>
                                </>
                              ) : '—'}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {options.length ? (
                                <select
                                  value=""
                                  onChange={(e) => e.target.value && requestChange([a._id], e.target.value, a.status === 'Interview' && e.target.value === 'Interview')}
                                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 hover:border-slate-400"
                                  aria-label={`Update status for ${a.student?.name}`}
                                >
                                  <option value="">Update…</option>
                                  {options.map((s) => (
                                    <option key={s} value={s}>
                                      {a.status === 'Interview' && s === 'Interview' ? 'Reschedule interview' : s === 'Interview' ? 'Schedule interview' : STATUS_LABEL[s] || s}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <span className="text-xs text-slate-400">Final</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </main>

      {modal?.type === 'interview' && (
        <InterviewModal
          count={modal.ids.length}
          reschedule={modal.reschedule}
          submitting={submitting}
          onClose={() => !submitting && setModal(null)}
          onSubmit={(extra) => runUpdate(modal.ids, 'Interview', extra)}
        />
      )}
      {modal?.type === 'offer' && (
        <OfferModal
          count={modal.ids.length}
          defaultCtc={drive?.package}
          submitting={submitting}
          onClose={() => !submitting && setModal(null)}
          onSubmit={(extra) => runUpdate(modal.ids, 'Offered', extra)}
        />
      )}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
