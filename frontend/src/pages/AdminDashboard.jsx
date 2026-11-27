import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  AppHeader, Card, Label, PageLoader, Spinner, Tabs, fmtDate, fmtDateTime,
  getErrorMessage, inputCls, primaryBtn, useToast,
} from '../components/ui';

const FUNNEL = ['Applied', 'Shortlisted', 'OA', 'Interview', 'Offered', 'Rejected'];
const FUNNEL_COLOR = {
  Applied: 'bg-slate-400', Shortlisted: 'bg-blue-500', OA: 'bg-violet-500',
  Interview: 'bg-amber-500', Offered: 'bg-emerald-500', Rejected: 'bg-red-500',
};
const BRANCH_PRESETS = ['ALL', 'CSE', 'IT', 'ECE', 'EEE', 'MECH', 'CIVIL'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

/* ------------------------------ Overview ------------------------------ */

function Kpi({ label, value, hint, accent = 'text-slate-900' }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p className={`mt-2 text-3xl font-semibold tracking-tight ${accent}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

function OverviewTab({ notify }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/analytics');
      setData(res.data.analytics);
    } catch (err) {
      notify('error', getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [notify]);
  useEffect(() => { load(); }, [load]);

  if (loading && !data) return <PageLoader />;
  if (!data) return <p className="py-16 text-center text-slate-500">Analytics are unavailable right now.</p>;

  const { overview, departments, drives, applicationFunnel } = data;
  const funnelMax = Math.max(1, ...FUNNEL.map((s) => applicationFunnel[s] || 0));
  const lpa = (n) => `${Number(n || 0).toFixed(2)} LPA`;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Placement rate" value={`${overview.placementPercentage}%`} accent="text-indigo-600"
          hint={`${overview.placedStudents} of ${overview.totalStudents} students placed`} />
        <Kpi label="Highest CTC" value={lpa(overview.highestCtc)} accent="text-emerald-600" />
        <Kpi label="Average CTC" value={lpa(overview.averageCtc)} hint="Best offer per placed student" />
        <Kpi label="Active drives" value={drives.active} hint={`${drives.closed} closed · ${drives.total} total`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card title="Department-wise placement" subtitle="Placed students as a share of each department"
          className="lg:col-span-3"
          action={<button onClick={load} disabled={loading} className="text-sm font-medium text-indigo-600 hover:text-indigo-800 disabled:opacity-50">Refresh</button>}>
          {departments.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">Upload students to see department data.</p>
          ) : (
            <ul className="space-y-4">
              {departments.map((d) => (
                <li key={d.department}>
                  <div className="mb-1.5 flex items-baseline justify-between text-sm">
                    <span className="font-medium text-slate-900">{d.department}</span>
                    <span className="text-slate-500">
                      {d.placed}/{d.totalStudents} · <span className="font-medium text-slate-800">{d.percentage}%</span>
                      {d.averageCtc > 0 && <> · avg {d.averageCtc} LPA</>}
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-indigo-500 transition-all" style={{ width: `${d.percentage}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Application funnel" subtitle={`Avg drive package ${lpa(drives.averagePackage)}`} className="lg:col-span-2">
          <ul className="space-y-3.5">
            {FUNNEL.map((s) => {
              const n = applicationFunnel[s] || 0;
              return (
                <li key={s}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="text-slate-700">{s}</span>
                    <span className="font-medium text-slate-900">{n}</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full rounded-full ${FUNNEL_COLOR[s]}`} style={{ width: `${(n / funnelMax) * 100}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
    </div>
  );
}

/* ------------------------------ Students ------------------------------ */

function StudentsTab({ notify }) {
  const fileRef = useRef(null);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);

  const [students, setStudents] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [registered, setRegistered] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => { setDebouncedQ(q.trim()); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/students', {
        params: { page, limit: 15, q: debouncedQ || undefined, registered: registered || undefined },
      });
      setStudents(data.students);
      setMeta({ page: data.page, pages: data.pages, total: data.total });
    } catch (err) {
      notify('error', getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedQ, registered, notify]);
  useEffect(() => { load(); }, [load]);

  const pickFile = (f) => {
    if (!f) return;
    if (!/\.(csv|xlsx|xls)$/i.test(f.name)) return notify('error', 'Only .csv, .xlsx or .xls files are allowed');
    if (f.size > 5 * 1024 * 1024) return notify('error', 'File too large (max 5 MB)');
    setFile(f);
    setResult(null);
  };

  const upload = async () => {
    if (!file || uploading) return;
    setUploading(true);
    const body = new FormData();
    body.append('file', file);
    try {
      const { data } = await api.post('/admin/students/upload', body, { headers: { 'Content-Type': 'multipart/form-data' } });
      setResult(data);
      notify(data.errors.length ? 'warning' : 'success', data.message);
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
      setPage(1);
      load();
    } catch (err) {
      const data = err.response?.data;
      if (data?.summary) setResult(data); // every row failed validation: still show why
      notify('error', getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const downloadTemplate = () => {
    const csv = 'Name,Roll Number,Email,Department,CGPA,Active Backlogs,Resume URL\nAarav Mehta,21CS001,aarav@college.edu,CSE,8.4,0,https://drive.example.com/aarav\n';
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'students_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <Card title="Bulk upload students" subtitle="CSV or Excel. Existing students are matched by email and updated; passwords are never touched."
        action={<button onClick={downloadTemplate} className="text-sm font-medium text-indigo-600 hover:text-indigo-800">Download template</button>}>
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); pickFile(e.dataTransfer.files[0]); }}
          className="flex flex-col items-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center"
        >
          <p className="text-sm text-slate-600">
            {file ? <span className="font-medium text-slate-900">{file.name}</span> : 'Drag a file here, or choose one'}
          </p>
          <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" onChange={(e) => pickFile(e.target.files[0])}
            className="text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-indigo-700 hover:file:bg-indigo-100" />
          <p className="text-xs text-slate-500">Columns: Name, Roll Number, Email, Department, CGPA, Active Backlogs, Resume URL</p>
          <button onClick={upload} disabled={!file || uploading} className={primaryBtn}>
            {uploading && <Spinner />} {uploading ? 'Uploading…' : 'Upload students'}
          </button>
        </div>

        {result && (
          <div className="mt-5">
            <div className="flex flex-wrap gap-3 text-sm">
              <span className="rounded-full bg-emerald-50 px-3 py-1 font-medium text-emerald-700">{result.summary.inserted} added</span>
              <span className="rounded-full bg-blue-50 px-3 py-1 font-medium text-blue-700">{result.summary.updated} updated</span>
              <span className="rounded-full bg-red-50 px-3 py-1 font-medium text-red-700">{result.summary.failed} failed</span>
            </div>
            {result.errors.length > 0 && (
              <div className="mt-3 max-h-56 overflow-auto rounded-lg border border-red-100">
                <table className="min-w-full text-sm">
                  <thead className="bg-red-50 text-left text-xs font-semibold uppercase text-red-700">
                    <tr><th className="px-3 py-2">Row</th><th className="px-3 py-2">Problem</th></tr>
                  </thead>
                  <tbody className="divide-y divide-red-50">
                    {result.errors.map((e, i) => (
                      <tr key={i}><td className="px-3 py-2 font-medium text-slate-800">{e.row ?? '—'}</td><td className="px-3 py-2 text-slate-700">{e.message}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </Card>

      <Card title="Student records" subtitle={`${meta.total} total`}
        action={
          <div className="flex flex-wrap gap-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, roll no." className={`${inputCls} w-56`} />
            <select value={registered} onChange={(e) => { setRegistered(e.target.value); setPage(1); }} className={`${inputCls} w-36`}>
              <option value="">All accounts</option>
              <option value="true">Claimed</option>
              <option value="false">Not claimed</option>
            </select>
          </div>
        }>
        <div className="-mx-5 -mb-5 overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Student</th><th className="px-4 py-3">Roll no.</th><th className="px-4 py-3">Dept</th>
                <th className="px-4 py-3">CGPA</th><th className="px-4 py-3">Backlogs</th><th className="px-4 py-3">Account</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={6} className="py-12 text-center text-indigo-600"><Spinner className="mx-auto h-6 w-6" /></td></tr>
              ) : students.length === 0 ? (
                <tr><td colSpan={6} className="py-12 text-center text-slate-500">No students found.</td></tr>
              ) : students.map((s) => (
                <tr key={s._id} className="hover:bg-slate-50">
                  <td className="px-5 py-3"><p className="font-medium text-slate-900">{s.name}</p><p className="text-xs text-slate-500">{s.email}</p></td>
                  <td className="px-4 py-3 text-slate-700">{s.profile?.rollNumber}</td>
                  <td className="px-4 py-3 text-slate-700">{s.profile?.department}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{s.profile?.cgpa}</td>
                  <td className="px-4 py-3 text-slate-700">{s.profile?.activeBacklogs}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${s.isRegistered ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                      {s.isRegistered ? 'Claimed' : 'Pending'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {meta.pages > 1 && (
          <div className="mt-6 flex items-center justify-between text-sm text-slate-600">
            <span>Page {meta.page} of {meta.pages}</span>
            <div className="flex gap-2">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-50 disabled:opacity-40">Previous</button>
              <button onClick={() => setPage((p) => Math.min(meta.pages, p + 1))} disabled={page >= meta.pages} className="rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-50 disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

/* ------------------------------- Drives ------------------------------- */

const EMPTY_DRIVE = {
  companyName: '', jobRole: '', description: '', location: '', minCgpa: '7.0',
  maxBacklogs: '0', package: '', deadline: '', recruiterId: '',
};
const nowLocalInput = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);

function DrivesTab({ notify }) {
  const [form, setForm] = useState(EMPTY_DRIVE);
  const [branches, setBranches] = useState([]);
  const [customBranch, setCustomBranch] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [drives, setDrives] = useState([]);
  const [recruiters, setRecruiters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState(null);

  const load = useCallback(async () => {
    try {
      const [d, r] = await Promise.all([api.get('/admin/drives'), api.get('/admin/recruiters')]);
      setDrives(d.data.drives);
      setRecruiters(r.data.recruiters);
    } catch (err) {
      notify('error', getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [notify]);
  useEffect(() => { load(); }, [load]);

  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: undefined })); };
  const toggleBranch = (b) => { setBranches((cur) => (cur.includes(b) ? cur.filter((x) => x !== b) : [...cur, b])); setErrors((x) => ({ ...x, branches: undefined })); };
  const addCustom = () => {
    const b = customBranch.trim().toUpperCase();
    if (b && !branches.includes(b)) setBranches((cur) => [...cur, b]);
    setCustomBranch('');
  };

  const validate = () => {
    const e = {};
    if (!form.companyName.trim()) e.companyName = 'Required';
    if (!form.jobRole.trim()) e.jobRole = 'Required';
    if (!form.description.trim()) e.description = 'Required';
    const cg = Number(form.minCgpa);
    if (form.minCgpa === '' || cg < 0 || cg > 10) e.minCgpa = 'Between 0 and 10';
    const bl = Number(form.maxBacklogs);
    if (form.maxBacklogs === '' || !Number.isInteger(bl) || bl < 0) e.maxBacklogs = 'Whole number, 0 or more';
    if (!(Number(form.package) > 0)) e.package = 'Must be greater than 0';
    if (!form.deadline || new Date(form.deadline) <= new Date()) e.deadline = 'Pick a future date and time';
    if (!branches.length) e.branches = 'Select at least one branch';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (saving || !validate()) return;
    setSaving(true);
    try {
      await api.post('/admin/drives', {
        companyName: form.companyName.trim(),
        jobRole: form.jobRole.trim(),
        description: form.description.trim(),
        location: form.location.trim() || undefined,
        minCgpa: Number(form.minCgpa),
        allowedBranches: branches,
        maxBacklogs: Number(form.maxBacklogs),
        package: Number(form.package),
        deadline: new Date(form.deadline).toISOString(),
        recruiterId: form.recruiterId || undefined,
      });
      notify('success', `Drive posted for ${form.companyName.trim()}`);
      setForm(EMPTY_DRIVE);
      setBranches([]);
      await load();
    } catch (err) {
      notify('error', getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (d) => {
    setTogglingId(d._id);
    try {
      await api.put(`/admin/drives/${d._id}`, { isActive: !d.isActive });
      notify('success', d.isActive ? 'Drive closed' : 'Drive reopened');
      await load();
    } catch (err) {
      notify('error', getErrorMessage(err));
    } finally {
      setTogglingId(null);
    }
  };

  const err = (k) => errors[k] && <p className="mt-1 text-xs text-red-600">{errors[k]}</p>;

  return (
    <div className="space-y-6">
      <Card title="Post a new drive" subtitle="Eligibility rules are enforced automatically when students apply.">
        <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
          <div><Label htmlFor="companyName">Company</Label><input id="companyName" value={form.companyName} onChange={set('companyName')} className={inputCls} />{err('companyName')}</div>
          <div><Label htmlFor="jobRole">Job role</Label><input id="jobRole" value={form.jobRole} onChange={set('jobRole')} className={inputCls} />{err('jobRole')}</div>
          <div className="sm:col-span-2"><Label htmlFor="description">Job description</Label><textarea id="description" rows={3} value={form.description} onChange={set('description')} className={inputCls} />{err('description')}</div>
          <div><Label htmlFor="minCgpa">Minimum CGPA</Label><input id="minCgpa" type="number" step="0.1" min="0" max="10" value={form.minCgpa} onChange={set('minCgpa')} className={inputCls} />{err('minCgpa')}</div>
          <div><Label htmlFor="maxBacklogs">Max active backlogs</Label><input id="maxBacklogs" type="number" min="0" value={form.maxBacklogs} onChange={set('maxBacklogs')} className={inputCls} />{err('maxBacklogs')}</div>
          <div><Label htmlFor="package">CTC package (LPA)</Label><input id="package" type="number" step="0.1" min="0" value={form.package} onChange={set('package')} className={inputCls} />{err('package')}</div>
          <div><Label htmlFor="deadline">Application deadline</Label><input id="deadline" type="datetime-local" min={nowLocalInput()} value={form.deadline} onChange={set('deadline')} className={inputCls} />{err('deadline')}</div>
          <div><Label htmlFor="location">Location (optional)</Label><input id="location" value={form.location} onChange={set('location')} className={inputCls} /></div>
          <div>
            <Label htmlFor="recruiterId">Assign recruiter (optional)</Label>
            <select id="recruiterId" value={form.recruiterId} onChange={set('recruiterId')} className={inputCls}>
              <option value="">Unassigned</option>
              {recruiters.map((r) => <option key={r._id} value={r._id}>{r.company} · {r.name}</option>)}
            </select>
          </div>

          <div className="sm:col-span-2">
            <Label>Allowed branches</Label>
            <div className="flex flex-wrap items-center gap-2">
              {[...new Set([...BRANCH_PRESETS, ...branches])].map((b) => (
                <button key={b} type="button" onClick={() => toggleBranch(b)} aria-pressed={branches.includes(b)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${branches.includes(b) ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                  {b}
                </button>
              ))}
              <input value={customBranch} onChange={(e) => setCustomBranch(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustom(); } }}
                placeholder="Other, press Enter" className="w-36 rounded-full border border-slate-300 px-3 py-1 text-xs outline-none focus:border-indigo-500" />
            </div>
            {err('branches')}
            <p className="mt-1.5 text-xs text-slate-500">Choose ALL to open the drive to every department.</p>
          </div>

          <div className="sm:col-span-2 flex justify-end">
            <button type="submit" disabled={saving} className={primaryBtn}>{saving && <Spinner />} Post drive</button>
          </div>
        </form>
      </Card>

      <Card title="All drives" subtitle={`${drives.length} posted`}>
        <div className="-mx-5 -mb-5 overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Drive</th><th className="px-4 py-3">Criteria</th><th className="px-4 py-3">CTC</th>
                <th className="px-4 py-3">Deadline</th><th className="px-4 py-3">Applicants</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={7} className="py-12 text-center text-indigo-600"><Spinner className="mx-auto h-6 w-6" /></td></tr>
              ) : drives.length === 0 ? (
                <tr><td colSpan={7} className="py-12 text-center text-slate-500">No drives yet. Post the first one above.</td></tr>
              ) : drives.map((d) => (
                <tr key={d._id} className="hover:bg-slate-50">
                  <td className="px-5 py-3">
                    <p className="font-medium text-slate-900">{d.companyName}</p>
                    <p className="text-xs text-slate-500">{d.jobRole}{d.recruiter ? ` · ${d.recruiter.name}` : ' · No recruiter'}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">CGPA ≥ {d.minCgpa}<br />≤ {d.maxBacklogs} backlogs<br />{d.allowedBranches.join(', ')}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{d.package} LPA</td>
                  <td className="px-4 py-3 text-slate-700">{fmtDateTime(d.deadline)}</td>
                  <td className="px-4 py-3 text-slate-700">{d.applicants} <span className="text-xs text-emerald-700">({d.offered} offered)</span></td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${d.isOpen ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{d.isOpen ? 'Open' : 'Closed'}</span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => toggleActive(d)} disabled={togglingId === d._id} className="text-sm font-medium text-indigo-600 hover:text-indigo-800 disabled:opacity-50">
                      {d.isActive ? 'Close' : 'Reopen'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

/* ----------------------------- Recruiters ----------------------------- */

function RecruitersTab({ notify }) {
  const [form, setForm] = useState({ name: '', email: '', company: '', password: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [recruiters, setRecruiters] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/recruiters');
      setRecruiters(data.recruiters);
    } catch (err) {
      notify('error', getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [notify]);
  useEffect(() => { load(); }, [load]);

  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: undefined })); };

  const submit = async (ev) => {
    ev.preventDefault();
    if (saving) return;
    const e = {};
    if (!form.name.trim()) e.name = 'Required';
    if (!EMAIL_RE.test(form.email.trim())) e.email = 'Enter a valid email';
    if (!form.company.trim()) e.company = 'Required';
    if (!PASSWORD_RE.test(form.password)) e.password = '8+ characters with a letter and a number';
    setErrors(e);
    if (Object.keys(e).length) return;

    setSaving(true);
    try {
      await api.post('/admin/recruiters', {
        name: form.name.trim(), email: form.email.trim(), company: form.company.trim(), password: form.password,
      });
      notify('success', `Recruiter account created for ${form.company.trim()}`);
      setForm({ name: '', email: '', company: '', password: '' });
      await load();
    } catch (err) {
      notify('error', getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const err = (k) => errors[k] && <p className="mt-1 text-xs text-red-600">{errors[k]}</p>;

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <Card title="Create recruiter account" subtitle="Share the credentials with the company contact." className="lg:col-span-2">
        <form onSubmit={submit} noValidate className="space-y-4">
          <div><Label htmlFor="r-name">Contact name</Label><input id="r-name" value={form.name} onChange={set('name')} className={inputCls} />{err('name')}</div>
          <div><Label htmlFor="r-company">Company</Label><input id="r-company" value={form.company} onChange={set('company')} className={inputCls} />{err('company')}</div>
          <div><Label htmlFor="r-email">Email</Label><input id="r-email" type="email" value={form.email} onChange={set('email')} className={inputCls} />{err('email')}</div>
          <div><Label htmlFor="r-password">Temporary password</Label><input id="r-password" type="text" autoComplete="off" value={form.password} onChange={set('password')} className={inputCls} />{err('password')}</div>
          <button type="submit" disabled={saving} className={`${primaryBtn} w-full`}>{saving && <Spinner />} Create account</button>
        </form>
      </Card>

      <Card title="Recruiters" subtitle={`${recruiters.length} accounts`} className="lg:col-span-3">
        {loading ? <PageLoader /> : recruiters.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">No recruiter accounts yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {recruiters.map((r) => (
              <li key={r._id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-medium text-slate-900">{r.company}</p>
                  <p className="text-sm text-slate-500">{r.name} · {r.email}</p>
                </div>
                <span className="text-xs text-slate-400">Added {fmtDate(r.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

/* ------------------------------- Page ------------------------------- */

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState('overview');
  const { notify, toastNode } = useToast();

  return (
    <div className="min-h-screen bg-slate-50">
      <AppHeader title="TPO Console" subtitle="Training & Placement Cell" user={user} onLogout={logout} />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Placement overview</h1>
        <p className="mt-1 mb-6 text-sm text-slate-600">Manage student records, drives and recruiters in one place.</p>
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'overview', label: 'Overview' },
            { id: 'students', label: 'Students' },
            { id: 'drives', label: 'Drives' },
            { id: 'recruiters', label: 'Recruiters' },
          ]}
        />
        <div className="mt-6">
          {tab === 'overview' && <OverviewTab notify={notify} />}
          {tab === 'students' && <StudentsTab notify={notify} />}
          {tab === 'drives' && <DrivesTab notify={notify} />}
          {tab === 'recruiters' && <RecruitersTab notify={notify} />}
        </div>
      </main>
      {toastNode}
    </div>
  );
}
