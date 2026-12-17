import { useState, useMemo } from 'react';
import {
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  AlertCircle,
  Leaf,
  Sprout,
  TrendingUp,
  Globe2,
  ShieldCheck,
} from 'lucide-react';
import './Auth.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

async function authRequest(path, body) {
  const res = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const fieldErrors = data.errors?.fieldErrors
      ? Object.values(data.errors.fieldErrors).flat().filter(Boolean)
      : [];
    const detail = fieldErrors.length ? `: ${fieldErrors[0]}` : '';
    throw new Error(
      `${data.message || `Request failed (${res.status})`}${detail}`
    );
  }

  return data;
}

const STRENGTH_META = [
  { label: 'Too short', color: '#c62828' },
  { label: 'Weak', color: '#c62828' },
  { label: 'Fair', color: '#c28d3f' },
  { label: 'Good', color: '#287653' },
  { label: 'Strong', color: '#176b45' },
];

function passwordScore(pw) {
  if (!pw || pw.length < 8) return 0;
  let score = 1;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return Math.min(4, score);
}

const FEATURES = [
  { label: 'Greener Communities', icon: Sprout },
  { label: 'Sustainable Growth', icon: TrendingUp },
  { label: 'Environmental Impact', icon: Globe2 },
];

export default function AuthPage({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isRegister = mode === 'register';
  const score = useMemo(() => passwordScore(form.password), [form.password]);
  const year = new Date().getFullYear();

  const update = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (error) setError('');
  };

  const switchMode = (next) => {
    setMode(next);
    setError('');
    setForm((f) => ({ name: '', email: f.email, password: '' }));
    setShowPassword(false);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (loading) return;

    setError('');
    setLoading(true);

    try {
      if (isRegister) {
        await authRequest('/auth/register', {
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
        });
      }

      const login = await authRequest('/auth/login', {
        email: form.email.trim(),
        password: form.password,
      });

      onAuthenticated(login.token, login.user);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="auth-root">
      <div className="auth-shell">
        {/* LEFT SHOWCASE */}
        <aside className="auth-showcase">
          <div className="auth-showcase__bg" aria-hidden="true" />

          <div className="auth-showcase__content">
            <div className="auth-badge">
              <span className="auth-badge__icon" aria-hidden="true">
                <Leaf size={14} strokeWidth={2.4} />
              </span>
              <span>Growing a Sustainable Future</span>
            </div>

            <h1 className="auth-brand-title">
              Terra<span>Sync</span>
            </h1>

            <p className="auth-tagline">
              Synchronizing Projects.
              <br />
              Sustaining <em>Earth.</em>
            </p>

            <p className="auth-desc">
              Manage environmental initiatives, monitor real-world impact and
              build a greener tomorrow.
            </p>

            <ul className="auth-features">
              {FEATURES.map(({ label, icon: Icon }, index) => (
                <li
                  key={label}
                  className={`auth-feature ${index === 0 ? 'is-active' : ''}`}
                >
                  <span className="auth-feature__icon" aria-hidden="true">
                    <Icon size={16} strokeWidth={2.2} />
                  </span>
                  <span>{label}</span>
                </li>
              ))}
            </ul>

            <div className="auth-showcase__footer">
              <span className="auth-quote">Small actions. Lasting impact.</span>
              <span className="auth-dots" aria-hidden="true">
                <i />
                <i />
                <i className="is-active" />
                <i />
              </span>
            </div>
          </div>
        </aside>

        {/* RIGHT FORM PANEL */}
        <main className="auth-panel">
          <div className="auth-mobilebrand">
            <span className="auth-mobilebrand__logo" aria-hidden="true">
              <Leaf size={18} strokeWidth={2.4} />
            </span>
            <span className="auth-mobilebrand__name">TerraSync</span>
          </div>

          <section className="auth-card">
            <div className="auth-eyebrow">
              <ShieldCheck size={12} strokeWidth={2.4} />
              <span>Eco Impact Workspace</span>
            </div>

            <h2 className="auth-title">
              {isRegister ? 'Join TerraSync' : 'Welcome back'}
            </h2>

            <p className="auth-sub">
              {isRegister
                ? 'Create your account to start tracking restoration impact.'
                : 'Sign in to continue to your workspace.'}
            </p>

            <form className="auth-form" onSubmit={submit} noValidate>
              {isRegister && (
                <div className="auth-field">
                  <label className="auth-label" htmlFor="auth-name">
                    Name
                  </label>
                  <input
                    id="auth-name"
                    className="auth-input"
                    type="text"
                    autoComplete="name"
                    placeholder="Your full name"
                    required
                    minLength={2}
                    maxLength={100}
                    autoFocus
                    value={form.name}
                    onChange={update('name')}
                  />
                </div>
              )}

              <div className="auth-field">
                <label className="auth-label" htmlFor="auth-email">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  className="auth-input"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  required
                  autoFocus={!isRegister}
                  value={form.email}
                  onChange={update('email')}
                />
              </div>

              <div className="auth-field">
                <label className="auth-label" htmlFor="auth-password">
                  Password
                </label>

                <div className="auth-inputwrap">
                  <input
                    id="auth-password"
                    className="auth-input auth-input--password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={
                      isRegister ? 'new-password' : 'current-password'
                    }
                    placeholder={
                      isRegister ? 'Minimum 8 characters' : 'Your password'
                    }
                    required
                    minLength={isRegister ? 8 : 1}
                    value={form.password}
                    onChange={update('password')}
                  />

                  <button
                    type="button"
                    className="auth-eye"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={
                      showPassword ? 'Hide password' : 'Show password'
                    }
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>

                {isRegister && form.password.length > 0 && (
                  <div className="auth-strength">
                    <div className="auth-strength__bars">
                      {[0, 1, 2, 3].map((i) => (
                        <span
                          key={i}
                          className="auth-strength__bar"
                          style={{
                            background:
                              i < score
                                ? STRENGTH_META[score].color
                                : undefined,
                          }}
                        />
                      ))}
                    </div>

                    <div className="auth-strength__label">
                      <span>Password strength</span>
                      <strong style={{ color: STRENGTH_META[score].color }}>
                        {STRENGTH_META[score].label}
                      </strong>
                    </div>
                  </div>
                )}
              </div>

              {error && (
                <div className="auth-error" role="alert">
                  <AlertCircle
                    size={16}
                    style={{ flexShrink: 0, marginTop: 1 }}
                  />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                className="auth-submit"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 size={17} className="auth-spinner" />
                    {isRegister ? 'Creating account…' : 'Signing in…'}
                  </>
                ) : (
                  <>
                    {isRegister ? 'Create Account' : 'Sign In'}
                    <ArrowRight size={17} className="auth-arrow" />
                  </>
                )}
              </button>
            </form>

            <p className="auth-switchline">
              {isRegister
                ? 'Already have an account? '
                : "Don't have an account? "}
              <button
                type="button"
                className="auth-link"
                onClick={() => switchMode(isRegister ? 'login' : 'register')}
              >
                {isRegister ? 'Sign In' : 'Register'}
              </button>
            </p>
          </section>

          <p className="auth-copyright">
            © {year} TerraSync · Building a greener future
          </p>
        </main>
      </div>
    </div>
);
}