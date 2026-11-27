import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ROLE_HOME = { admin: '/admin', student: '/student', recruiter: '/recruiter' };
const ROLES = [
  { id: 'student', label: 'Student' },
  { id: 'recruiter', label: 'Recruiter' },
  { id: 'admin', label: 'Admin / TPO' },
];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

const getErrorMessage = (err) => {
  const data = err?.response?.data;
  if (data?.errors?.length) return data.errors[0].message;
  if (data?.message) return data.message;
  if (err?.request && !err?.response) return 'Unable to reach the server. Check your connection and try again.';
  return err?.message || 'Something went wrong. Please try again.';
};

function Spinner() {
  return (
    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25" />
      <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="opacity-75" />
    </svg>
  );
}

function Field({ id, label, error, hint, right, ...props }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <label htmlFor={id} className="text-sm font-medium text-slate-700">{label}</label>
        {right}
      </div>
      <input
        id={id}
        name={id}
        aria-invalid={Boolean(error)}
        className={`block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:ring-2 ${
          error ? 'border-red-400 focus:ring-red-200' : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-200'
        }`}
        {...props}
      />
      {error ? (
        <p className="mt-1.5 text-xs text-red-600">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

export default function Login() {
  const { user, loading, login, claimAccount } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('signin'); // 'signin' | 'claim'
  const [role, setRole] = useState('student');
  const [form, setForm] = useState({ email: '', password: '', rollNumber: '', confirm: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  if (!loading && user) return <Navigate to={ROLE_HOME[user.role] || '/login'} replace />;

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setFieldErrors((fe) => ({ ...fe, [name]: undefined }));
    setError('');
  };

  const switchMode = (next) => {
    setMode(next);
    setError('');
    setFieldErrors({});
    setShowPassword(false);
    setForm((f) => ({ ...f, password: '', confirm: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!EMAIL_RE.test(form.email.trim())) errs.email = 'Enter a valid email address';
    if (mode === 'signin') {
      if (!form.password) errs.password = 'Password is required';
    } else {
      if (!form.rollNumber.trim()) errs.rollNumber = 'Roll number is required';
      if (!PASSWORD_RE.test(form.password)) errs.password = 'Use at least 8 characters with a letter and a number';
      if (form.confirm !== form.password) errs.confirm = 'Passwords do not match';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (submitting || !validate()) return;
    setSubmitting(true);
    setError('');
    try {
      const signedIn =
        mode === 'signin'
          ? await login(form.email.trim(), form.password, role)
          : await claimAccount({
              email: form.email.trim(),
              rollNumber: form.rollNumber.trim(),
              password: form.password,
            });
      navigate(ROLE_HOME[signedIn?.role] || '/', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  const isClaim = mode === 'claim';

  return (
    <div className="grid min-h-screen bg-slate-50 lg:grid-cols-2">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-700 via-indigo-800 to-slate-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/5" />
        <div className="absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-white/5" />
        <div className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-lg font-bold">P</div>
          <span className="text-lg font-semibold tracking-tight">Placement Portal</span>
        </div>
        <div className="relative max-w-md">
          <h1 className="text-4xl font-semibold leading-tight tracking-tight">
            Every campus drive, one clean pipeline.
          </h1>
          <p className="mt-4 text-indigo-100">
            Eligibility checks, applications and interview scheduling, automated for TPOs, recruiters and students.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-indigo-100">
            {[
              'Instant eligibility badges on every drive',
              'One-click apply with a live status tracker',
              'Bulk shortlisting and interview slot allocation',
            ].map((t) => (
              <li key={t} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-5 w-5 flex-none items-center justify-center rounded-full bg-white/15 text-xs">✓</span>
                {t}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-indigo-200">© {new Date().getFullYear()} Training &amp; Placement Cell</p>
      </aside>

      {/* Form panel */}
      <main className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 font-bold text-white">P</div>
            <span className="text-lg font-semibold text-slate-900">Placement Portal</span>
          </div>

          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            {isClaim ? 'Claim your student account' : 'Welcome back'}
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            {isClaim
              ? 'Use the roll number and email your TPO registered for you to set a password.'
              : 'Sign in to continue to your dashboard.'}
          </p>

          <form onSubmit={onSubmit} noValidate className="mt-8 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            {!isClaim && (
              <div>
                <span className="mb-1.5 block text-sm font-medium text-slate-700">I am signing in as</span>
                <div role="radiogroup" className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
                  {ROLES.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      role="radio"
                      aria-checked={role === r.id}
                      onClick={() => setRole(r.id)}
                      className={`rounded-md px-2 py-2 text-xs font-medium transition sm:text-sm ${
                        role === r.id ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {error && (
              <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700">
                <span className="mt-0.5 font-bold">!</span>
                <span>{error}</span>
              </div>
            )}

            {isClaim && (
              <Field
                id="rollNumber"
                label="Roll number"
                placeholder="e.g. 21CS001"
                autoComplete="off"
                value={form.rollNumber}
                onChange={onChange}
                error={fieldErrors.rollNumber}
              />
            )}

            <Field
              id="email"
              type="email"
              label={isClaim ? 'Official email' : 'Email'}
              placeholder="you@college.edu"
              autoComplete="email"
              value={form.email}
              onChange={onChange}
              error={fieldErrors.email}
            />

            <Field
              id="password"
              type={showPassword ? 'text' : 'password'}
              label={isClaim ? 'Create password' : 'Password'}
              placeholder={isClaim ? 'At least 8 characters' : 'Enter your password'}
              autoComplete={isClaim ? 'new-password' : 'current-password'}
              value={form.password}
              onChange={onChange}
              error={fieldErrors.password}
              hint={isClaim ? 'Minimum 8 characters, including a letter and a number.' : undefined}
              right={
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              }
            />

            {isClaim && (
              <Field
                id="confirm"
                type={showPassword ? 'text' : 'password'}
                label="Confirm password"
                autoComplete="new-password"
                value={form.confirm}
                onChange={onChange}
                error={fieldErrors.confirm}
              />
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {submitting && <Spinner />}
              {submitting ? (isClaim ? 'Claiming account…' : 'Signing in…') : isClaim ? 'Claim account' : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            {isClaim ? (
              <>
                Already claimed your account?{' '}
                <button type="button" onClick={() => switchMode('signin')} className="font-semibold text-indigo-600 hover:text-indigo-800">
                  Sign in
                </button>
              </>
            ) : (
              <>
                First time?{' '}
                <button type="button" onClick={() => { setRole('student'); switchMode('claim'); }} className="font-semibold text-indigo-600 hover:text-indigo-800">
                  Claim your account
                </button>
              </>
            )}
          </p>

          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
            <p className="font-semibold text-slate-800 mb-2">Demo Accounts (Click to auto-fill):</p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setRole('admin');
                  switchMode('signin');
                  setForm({ email: 'tpo@college.edu', password: 'ChangeMe123', rollNumber: '', confirm: '' });
                }}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-slate-700 hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-700 transition"
              >
                Admin: tpo@college.edu
              </button>
              <button
                type="button"
                onClick={() => {
                  setRole('student');
                  switchMode('signin');
                  setForm({ email: 'aarav@college.edu', password: 'Password123', rollNumber: '', confirm: '' });
                }}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-slate-700 hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-700 transition"
              >
                Student: aarav@college.edu
              </button>
              <button
                type="button"
                onClick={() => {
                  setRole('recruiter');
                  switchMode('signin');
                  setForm({ email: 'recruiter@google.com', password: 'Password123', rollNumber: '', confirm: '' });
                }}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-slate-700 hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-700 transition"
              >
                Recruiter: recruiter@google.com
              </button>
              <button
                type="button"
                onClick={() => {
                  setRole('student');
                  switchMode('claim');
                  setForm({ email: 'rohan@college.edu', rollNumber: '21EC022', password: 'Password123', confirm: 'Password123' });
                }}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-slate-700 hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-700 transition"
              >
                Claim: rohan@college.edu
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
