import { useState, useEffect, useMemo } from 'react';
import {
  FolderKanban,
  Activity,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  Plus,
  Search,
  ArrowLeft,
  Pencil,
  Trash2,
  X,
  Save,
  Calendar,
  Clock,
  Printer,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  ArrowRight,
  AlertCircle,
  Mail,
  Lock,
  User,
  TreePine,
  Sprout,
  Globe,
  Leaf,
  ArrowUpRight,
  Sparkles,
} from 'lucide-react';

import Navbar from './components/Navbar.jsx';
import PageHeader from './components/PageHeader.jsx';
import StatCard from './components/StatCard.jsx';
import Badge from './components/Badge.jsx';
import ProjectStatusPieChart from './components/charts/ProjectStatusPieChart.jsx';
import CategoryBarChart from './components/charts/CategoryBarChart.jsx';
import Skeleton from './components/Skeleton.jsx';
import DashboardView from './components/Dashboard.jsx';
import Projects from './components/Projects.jsx';
import ProjectLocationMap from './components/ProjectLocationMap.jsx';
import ProjectEvidence from "./components/ProjectEvidence";
import Reports from './components/Reports.jsx';
const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

/* ============ API helper ============ */

async function apiFetch(path, { token, ...options } = {}) {
  const t = token ?? localStorage.getItem('token');
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(t ? { Authorization: `Bearer ${t}` } : {}),
      ...options.headers,
    },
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

/* ============ Utils ============ */

const formatDate = (d) => {
  if (!d) return '—';
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return String(d);
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const formatShortDate = (d) => {
  if (!d) return '';
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return String(d);
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

const formatDateTime = (d) => {
  if (!d) return '—';
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return String(d);
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const progressPercent = (achieved, target) => {
  if (!target || Number(target) <= 0) return 0;
  return Math.round((Number(achieved) / Number(target)) * 1000) / 10;
};

const statusTone = (status) =>
  ({
    planned: 'neutral',
    ongoing: 'brand',
    completed: 'success',
    on_hold: 'warning',
  }[status] || 'neutral');

const statusLabel = (status) =>
  ({
    planned: 'Planned',
    ongoing: 'Ongoing',
    completed: 'Completed',
    on_hold: 'On hold',
  }[status] || status);

const STRENGTH_META = [
  { label: 'Too short', color: 'var(--danger)' },
  { label: 'Weak', color: 'var(--danger)' },
  { label: 'Fair', color: 'var(--warning)' },
  { label: 'Good', color: 'var(--brand)' },
  { label: 'Strong', color: 'var(--success)' },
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

/* =========================================================
   AUTH SCREEN (Login / Register)
   ========================================================= */

const NATURE_SCENES = [
  {
    id: 'emerald-forest',
    url: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=2000&q=80',
    label: 'Forest Restoration',
  },
  {
    id: 'waterfall',
    url: 'https://images.unsplash.com/photo-1433086966358-54859d0ed716?auto=format&fit=crop&w=2000&q=80',
    label: 'Water Conservation',
  },
  {
    id: 'windmills',
    url: 'https://images.unsplash.com/photo-1466611653911-95081537e5b7?auto=format&fit=crop&w=2000&q=80',
    label: 'Clean Energy',
  },
  {
    id: 'savannah-tree',
    url: 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=2000&q=80',
    label: 'Tree Plantation',
  },
  {
    id: 'mountain-river',
    url: 'https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=2000&q=80',
    label: 'Sustainability',
  }
]

const PILLARS = [
  {
    id: 'communities',
    title: 'Greener Communities',
    icon: TreePine,
  },
  {
    id: 'growth',
    title: 'Sustainable Growth',
    icon: Sprout,
  },
  {
    id: 'impact',
    title: 'Environmental Impact',
    icon: Globe,
  },
];

function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [pillarIdx, setPillarIdx] = useState(0);
  const [flipTick, setFlipTick] = useState(0);

  const isRegister = mode === 'register';
  const score = useMemo(() => passwordScore(form.password), [form.password]);

  useEffect(() => {
    const id = setInterval(() => {
      setSceneIdx((prev) => (prev + 1) % NATURE_SCENES.length);
      setPillarIdx((prev) => (prev + 1) % PILLARS.length);
      setFlipTick((t) => t + 1);
    }, 4200);
    return () => clearInterval(id);
  }, []);

  const update = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (error) setError('');
    if (notice) setNotice('');
  };

  const switchMode = (next) => {
    setMode(next);
    setError('');
    setNotice('');
    setForm((f) => ({ name: '', email: f.email, password: '' }));
    setShowPassword(false);
    setSceneIdx((prev) => (prev + 1) % NATURE_SCENES.length);
    setFlipTick((t) => t + 1);
  };

  const selectPillar = (idx) => {
    setPillarIdx(idx);
    setSceneIdx((prev) => (prev + 1) % NATURE_SCENES.length);
    setFlipTick((t) => t + 1);
  };

  const selectScene = (idx) => {
    setSceneIdx(idx);
    setPillarIdx(idx % PILLARS.length);
    setFlipTick((t) => t + 1);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError('');
    setNotice('');
    setLoading(true);
    try {
      if (isRegister) {
        await apiFetch('/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            name: form.name.trim(),
            email: form.email.trim(),
            password: form.password,
          }),
        });
        setMode('login');
        setForm((f) => ({ name: '', email: f.email.trim(), password: '' }));
        setShowPassword(false);
        setSceneIdx((prev) => (prev + 1) % NATURE_SCENES.length);
        setFlipTick((t) => t + 1);
        setNotice('Account created! Please sign in to continue.');
        setLoading(false);
        return;
      }
      const login = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: form.email.trim(),
          password: form.password,
        }),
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
        <aside className="auth-brandpanel">
          <div className="auth-bg-stack" aria-hidden="true">
            {NATURE_SCENES.map((scene, idx) => (
              <div
                key={scene.id}
                className={`auth-bg-slide auth-bg-slide--${idx % 3} ${
                  idx === sceneIdx ? 'is-active' : ''
                }`}
                style={{ backgroundImage: `url(${scene.url})` }}
                role="img"
                aria-label={scene.label}
              />
            ))}
          </div>
          <div className="auth-bg-scrim" aria-hidden="true" />
          <div className="auth-orb" aria-hidden="true" />

          <div
            key={`panel-${mode}`}
            className="auth-brandpanel__inner is-mode-sync"
          >
            <div className="auth-brand-header">
              <span className="auth-brand-header__icon" aria-hidden="true">
                <Leaf size={15} strokeWidth={2.2} />
              </span>
              <span className="auth-brand-header__text">
                Growing a sustainable future
              </span>
            </div>

            <h1 className="auth-hero">
              Terra<span className="auth-hero__accent">Sync</span>
            </h1>

            <div className="auth-subhead">
              <span>Synchronizing Projects.</span>
              <span>
                Sustaining <em className="auth-subhead__accent">Earth.</em>
              </span>
            </div>

            <p className="auth-tagline">
              Manage environmental initiatives, monitor real-world impact and
              build a greener tomorrow.
            </p>

            <div className="auth-pillars">
              {PILLARS.map((p, idx) => {
                const isActive = idx === pillarIdx;
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={`auth-pillar-row ${isActive ? 'is-active' : ''}`}
                    onClick={() => selectPillar(idx)}
                  >
                    <span className="auth-pillar-row__icon">
                      <p.icon size={16} strokeWidth={1.9} />
                    </span>
                    <span className="auth-pillar-row__text">{p.title}</span>
                    {isActive && (
                      <span
                        key={flipTick}
                        className="auth-pillar-row__progress"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="auth-panel-footer">
              <span className="auth-panel-footer__quote">
                Small actions. Lasting impact.
              </span>

              <div className="auth-scene-dots" aria-label="Nature scenes">
                {NATURE_SCENES.map((scene, idx) => (
                  <button
                    key={scene.id}
                    type="button"
                    className={`auth-scene-dot ${
                      idx === sceneIdx ? 'is-active' : ''
                    }`}
                    onClick={() => selectScene(idx)}
                    aria-label={`Show ${scene.label}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </aside>

        <main className="auth-formpanel">
          <div className="auth-form-orb auth-form-orb--top" aria-hidden="true" />
          <div className="auth-form-orb auth-form-orb--bottom" aria-hidden="true" />

          <div className="auth-mobilebrand">
            <span className="auth-mobilebrand__mark">
              <Leaf size={18} strokeWidth={2} />
            </span>
            <div>
              <div className="auth-mobilebrand__name">TerraSync</div>
              <div className="auth-mobilebrand__sub">
                Synchronizing projects. Sustaining earth.
              </div>
            </div>
          </div>

          <div className="auth-card">
            <div className="auth-card__topbar" aria-hidden="true">
              <div key={flipTick} className="auth-card__topbar-fill" />
            </div>
            <div className="auth-card__inner" key={mode}>
              <div className="auth-stagger">
                <header className="auth-head">
                  <div className="auth-eyebrow-pill">
                    {isRegister
                      ? 'Join the Green Movement'
                      : 'Eco Impact Workspace'}
                  </div>
                  <h2 className="auth-title">
                    {isRegister ? (
                      <>
                        Create <span className="auth-title__accent">account</span>
                      </>
                    ) : (
                      <>
                        Welcome <span className="auth-title__accent">back</span>
                      </>
                    )}
                  </h2>
                  <p className="auth-sub">
                    {isRegister
                      ? 'Join TerraSync to start tracking environmental initiatives.'
                      : 'Sign in to continue to your workspace.'}
                  </p>
                </header>

                <form className="auth-form" onSubmit={submit} noValidate>
                  {isRegister && (
                    <div className="auth-field">
                      <label className="auth-label" htmlFor="auth-name">
                        Full name
                      </label>
                      <div className="auth-inputwrap">
                        <span className="auth-input-icon">
                          <User size={17} />
                        </span>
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
                    </div>
                  )}

                  <div className="auth-field">
                    <label className="auth-label" htmlFor="auth-email">
                      Email address
                    </label>
                    <div className="auth-inputwrap">
                      <span className="auth-input-icon">
                        <Mail size={17} />
                      </span>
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
                  </div>

                  <div className="auth-field">
                    <label className="auth-label" htmlFor="auth-password">
                      Password
                    </label>
                    <div className="auth-inputwrap">
                      <span className="auth-input-icon">
                        <Lock size={17} />
                      </span>
                      <input
                        id="auth-password"
                        className="auth-input auth-input--with-eye"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={
                          isRegister ? 'new-password' : 'current-password'
                        }
                        placeholder={
                          isRegister
                            ? 'Minimum 8 characters'
                            : 'Enter your password'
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

                  {notice && (
                    <div className="auth-notice" role="status">
                      <CheckCircle2
                        size={16}
                        style={{ flexShrink: 0, marginTop: 1 }}
                      />
                      <span>{notice}</span>
                    </div>
                  )}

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
              </div>
            </div>
          </div>

          <p className="auth-outside-footer">
            © 2026 TerraSync · Building a greener future
          </p>
        </main>
      </div>
    </div>
  );
}

/* =========================================================
   DASHBOARD PAGE
   ========================================================= */

const RECENT_CARD_THEMES = [
  {
    bg: 'linear-gradient(155deg, rgba(224, 242, 254, 0.92) 0%, rgba(255, 255, 255, 0.96) 65%, rgba(240, 249, 255, 0.94) 100%)',
    border: 'rgba(2, 132, 199, 0.32)',
    topBar: 'linear-gradient(90deg, #0284c7, #38bdf8)',
    catColor: '#0369a1',
    barFill: 'linear-gradient(90deg, #0284c7, #10b981)',
  },
  {
    bg: 'linear-gradient(155deg, rgba(209, 250, 229, 0.92) 0%, rgba(255, 255, 255, 0.96) 65%, rgba(236, 253, 245, 0.94) 100%)',
    border: 'rgba(16, 185, 129, 0.32)',
    topBar: 'linear-gradient(90deg, #059669, #34d399)',
    catColor: '#065f46',
    barFill: 'linear-gradient(90deg, #059669, #eab308)',
  },
  {
    bg: 'linear-gradient(155deg, rgba(254, 243, 199, 0.92) 0%, rgba(255, 255, 255, 0.96) 65%, rgba(255, 251, 235, 0.94) 100%)',
    border: 'rgba(245, 158, 11, 0.35)',
    topBar: 'linear-gradient(90deg, #f59e0b, #fbbf24)',
    catColor: '#92400e',
    barFill: 'linear-gradient(90deg, #0284c7, #10b981, #f59e0b)',
  },
  {
    bg: 'linear-gradient(155deg, rgba(237, 233, 254, 0.92) 0%, rgba(255, 255, 255, 0.96) 65%, rgba(245, 243, 255, 0.94) 100%)',
    border: 'rgba(139, 92, 246, 0.32)',
    topBar: 'linear-gradient(90deg, #7c3aed, #a78bfa)',
    catColor: '#5b21b6',
    barFill: 'linear-gradient(90deg, #0284c7, #10b981)',
  },
  {
    bg: 'linear-gradient(155deg, rgba(255, 228, 230, 0.92) 0%, rgba(255, 255, 255, 0.96) 65%, rgba(255, 241, 242, 0.94) 100%)',
    border: 'rgba(225, 29, 72, 0.3)',
    topBar: 'linear-gradient(90deg, #e11d48, #fb7185)',
    catColor: '#9f1239',
    barFill: 'linear-gradient(90deg, #0284c7, #10b981)',
  },
];

function Dashboard({ token, user, onOpenProject, onNewProject, onViewAll }) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    apiFetch('/dashboard/summary', { token })
      .then((data) => {
        if (!cancelled) setSummary(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const stats = summary?.statistics ?? {};
  const canCreate = user?.role === 'admin' || user?.role === 'project_manager';

  const statusData = useMemo(
    () =>
      [
        { status: 'Active', count: Number(stats.activeProjects || 0) },
        { status: 'Completed', count: Number(stats.completedProjects || 0) },
        { status: 'Planned', count: Number(stats.plannedProjects || 0) },
        { status: 'Delayed', count: Number(stats.delayedProjects || 0) },
        { status: 'On Hold', count: Number(stats.onHoldProjects || 0) },
      ].filter((item) => item.count > 0),
    [
      stats.activeProjects,
      stats.completedProjects,
      stats.plannedProjects,
      stats.delayedProjects,
      stats.onHoldProjects,
    ]
  );

  return (
    <div className="page animate-in">
      <PageHeader
        eyebrow="Overview"
        title="Dashboard"
        subtitle="Track restoration progress across all active sites."
        action={
          canCreate && (
            <button className="btn" onClick={onNewProject}>
              <Plus size={16} /> New Project
            </button>
          )
        }
      />

      {error && (
        <div
          className="callout callout--danger"
          style={{ marginBottom: 'var(--s-5)' }}
        >
          {error}
        </div>
      )}

      <div className="stat-grid">
        {loading ? (
          <>
            <Skeleton height={112} radius={14} />
            <Skeleton height={112} radius={14} />
            <Skeleton height={112} radius={14} />
            <Skeleton height={112} radius={14} />
          </>
        ) : (
          <>
            <div className="stagger" style={{ height: '100%' }}>
              <StatCard
                label="Total Projects"
                value={stats.totalProjects ?? 0}
                icon={FolderKanban}
                hint="all sites"
              />
            </div>
            <div className="stagger" style={{ height: '100%' }}>
              <StatCard
                label="Active"
                value={stats.activeProjects ?? 0}
                icon={Activity}
                trend={{ text: 'in progress', tone: 'brand' }}
              />
            </div>
            <div className="stagger" style={{ height: '100%' }}>
              <StatCard
                label="Completed"
                value={stats.completedProjects ?? 0}
                icon={CheckCircle2}
                trend={{ text: 'done', tone: 'success' }}
              />
            </div>
            <div className="stagger" style={{ height: '100%' }}>
              <StatCard
                label="Delayed"
                value={stats.delayedProjects ?? 0}
                icon={AlertTriangle}
                trend={
                  stats.delayedProjects > 0
                    ? { text: 'needs attention', tone: 'danger' }
                    : { text: 'on track', tone: 'success' }
                }
              />
            </div>
          </>
        )}
      </div>

      <div className="section charts-grid">
        <div className="card">
          <div className="cluster" style={{ justifyContent: 'space-between' }}>
            <div>
              <div className="card__label">Breakdown</div>
              <h3 style={{ marginTop: 4 }}>Projects by category</h3>
            </div>
            <Badge tone="brand" dot={false}>
              {stats.totalProjects ?? 0} Total
            </Badge>
          </div>
          <div style={{ marginTop: 'var(--s-4)' }}>
            {loading ? (
              <Skeleton height={245} radius={10} />
            ) : (
              <CategoryBarChart
                data={summary?.categoryAnalytics ?? []}
                xKey="category"
                dataKey="project_count"
                name="Projects"
                height={245}
              />
            )}
          </div>
        </div>

        <div className="card">
          <div className="cluster" style={{ justifyContent: 'space-between' }}>
            <div>
              <div className="card__label">Status & Forecast</div>
              <h3 style={{ marginTop: 4 }}>Projects by status</h3>
            </div>
            <Badge tone="success" dot={false}>
              <span className="dot-live" /> Live Forecast
            </Badge>
          </div>
          <div style={{ marginTop: 'var(--s-4)' }}>
            {loading ? (
              <Skeleton height={245} radius={10} />
            ) : (
              <ProjectStatusPieChart data={statusData} height={245} />
            )}
          </div>
        </div>
      </div>

      {!loading && (summary?.recentProjects?.length ?? 0) > 0 && (
        <section
          className="section"
          style={{
            background:
              'linear-gradient(160deg, rgba(255, 255, 255, 0.78) 0%, rgba(240, 253, 250, 0.72) 55%, rgba(254, 252, 232, 0.75) 100%)',
            backdropFilter: 'blur(14px)',
            border: '1px solid rgba(7, 59, 76, 0.14)',
            borderRadius: 22,
            padding: '24px',
            boxShadow: '0 20px 44px -24px rgba(7, 59, 76, 0.25)',
          }}
        >
          <div
            className="cluster"
            style={{
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '20px',
              paddingBottom: '14px',
              borderBottom: '1px dashed rgba(7, 59, 76, 0.16)',
            }}
          >
            <div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontFamily: "'Cinzel', Georgia, serif",
                  fontSize: 11,
                  fontWeight: 800,
                  letterSpacing: '0.14em',
                  textTransform: 'uppercase',
                  color: '#0e7490',
                  marginBottom: 4,
                }}
              >
                <Sparkles size={13} />
                <span>Field Initiatives</span>
              </div>
              <h2
                style={{
                  marginBottom: 0,
                  fontSize: '1.5rem',
                  color: '#073b4c',
                }}
              >
                Recent projects
              </h2>
            </div>

            <div className="cluster cluster-sm" style={{ gap: 10 }}>
              <span
                style={{
                  padding: '6px 12px',
                  borderRadius: 999,
                  background: 'rgba(255, 255, 255, 0.85)',
                  border: '1px solid rgba(7, 59, 76, 0.14)',
                  fontFamily: "'Josefin Sans', sans-serif",
                  fontSize: 12,
                  fontWeight: 700,
                  color: '#073b4c',
                }}
              >
                Showing {summary.recentProjects.length} Active Sites
              </span>
              <button
                className="btn btn--ghost btn--sm"
                onClick={onViewAll}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  background: '#073b4c',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: 999,
                  padding: '8px 16px',
                  fontFamily: "'Syne', sans-serif",
                  fontWeight: 700,
                }}
              >
                <span>View all</span>
                <ArrowUpRight size={14} />
              </button>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(265px, 1fr))',
              gap: '18px',
            }}
          >
            {summary.recentProjects.map((p, idx) => {
              const pct = progressPercent(p.achieved_value, p.target_value);
              const theme = RECENT_CARD_THEMES[idx % RECENT_CARD_THEMES.length];

              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onOpenProject(p.id)}
                  style={{
                    position: 'relative',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    textAlign: 'left',
                    background: theme.bg,
                    border: `1.5px solid ${theme.border}`,
                    borderRadius: 18,
                    padding: '20px 18px 16px',
                    boxShadow: '0 12px 26px -16px rgba(7, 59, 76, 0.25)',
                    cursor: 'pointer',
                    transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-4px)';
                    e.currentTarget.style.boxShadow =
                      '0 18px 32px -14px rgba(7, 59, 76, 0.32)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow =
                      '0 12px 26px -16px rgba(7, 59, 76, 0.25)';
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      height: 4,
                      background: theme.topBar,
                    }}
                  />

                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        marginBottom: 10,
                      }}
                    >
                      <span
                        style={{
                          fontFamily: "'Cinzel', Georgia, serif",
                          fontSize: 10.5,
                          fontWeight: 800,
                          letterSpacing: '0.11em',
                          textTransform: 'uppercase',
                          color: theme.catColor,
                        }}
                      >
                        {p.category}
                      </span>
                      <Badge tone={statusTone(p.status)} dot={false}>
                        {statusLabel(p.status)}
                      </Badge>
                    </div>

                    <div
                      style={{
                        fontFamily: "'Playfair Display', Georgia, serif",
                        fontSize: '1.12rem',
                        fontWeight: 700,
                        lineHeight: 1.3,
                        color: '#073b4c',
                        marginBottom: 8,
                      }}
                    >
                      {p.name}
                    </div>

                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        fontFamily: "'Cormorant Garamond', Georgia, serif",
                        fontStyle: 'italic',
                        fontSize: '0.98rem',
                        fontWeight: 700,
                        color: '#335c67',
                        marginBottom: 16,
                      }}
                    >
                      <MapPin size={13} style={{ flexShrink: 0 }} />
                      <span>{p.location}</span>
                    </div>
                  </div>

                  <div
                    style={{
                      background: 'rgba(255, 255, 255, 0.72)',
                      border: '1px solid rgba(7, 59, 76, 0.1)',
                      borderRadius: 12,
                      padding: '10px 12px',
                    }}
                  >
                    <div
                      style={{
                        height: 7,
                        borderRadius: 999,
                        background: 'rgba(7, 59, 76, 0.1)',
                        overflow: 'hidden',
                        marginBottom: 8,
                      }}
                    >
                      <div
                        style={{
                          width: `${Math.min(100, pct)}%`,
                          height: '100%',
                          borderRadius: 999,
                          background: theme.barFill,
                        }}
                      />
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontFamily: "'Josefin Sans', sans-serif",
                        fontSize: 12.5,
                        fontWeight: 700,
                      }}
                    >
                      <span style={{ color: '#059669' }}>{pct}%</span>
                      <span style={{ color: '#4b6b78' }}>
                        {Number(p.achieved_value).toLocaleString()} /{' '}
                        {Number(p.target_value).toLocaleString()} {p.unit}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

/* =========================================================
   SITES PAGE
   ========================================================= */

function SitesPage({ token, onOpenProject }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiFetch('/projects', { token })
      .then((data) => {
        if (!cancelled) setProjects(data.projects ?? []);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const sites = useMemo(() => {
    const map = new Map();
    projects.forEach((p) => {
      const key = (p.location || 'Unspecified site').trim();
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(p);
    });
    return Array.from(map.entries())
      .map(([location, items]) => {
        const avg =
          items.reduce(
            (sum, p) => sum + progressPercent(p.achieved_value, p.target_value),
            0
          ) / items.length;
        return {
          location,
          items,
          avg: Math.round(avg * 10) / 10,
        };
      })
      .sort((a, b) => b.items.length - a.items.length);
  }, [projects]);

  return (
    <div className="page animate-in">
      <PageHeader
        eyebrow="Locations"
        title="Sites"
        subtitle="Projects grouped by restoration location."
      />

      {error && <div className="callout callout--danger">{error}</div>}

      {loading ? (
        <div className="project-grid">
          <Skeleton height={180} radius={14} />
          <Skeleton height={180} radius={14} />
        </div>
      ) : sites.length === 0 ? (
        <div className="card empty-state">
          <MapPin size={36} />
          <h3>No sites yet</h3>
          <p className="muted">Projects will be grouped by location here.</p>
        </div>
      ) : (
        <div className="project-grid stagger">
          {sites.map((site) => (
            <div key={site.location} className="card">
              <div
                className="cluster"
                style={{
                  justifyContent: 'space-between',
                  marginBottom: 'var(--s-2)',
                }}
              >
                <div className="cluster cluster-sm" style={{ gap: 6 }}>
                  <MapPin size={16} style={{ color: 'var(--brand)' }} />
                  <span style={{ fontWeight: 600 }}>{site.location}</span>
                </div>
                <Badge tone="brand">
                  {site.items.length}{' '}
                  {site.items.length === 1 ? 'project' : 'projects'}
                </Badge>
              </div>

              <div className="progress-track" style={{ margin: '10px 0 6px' }}>
                <div
                  className="progress-fill"
                  style={{ width: `${site.avg}%` }}
                />
              </div>
              <div
                className="subtle"
                style={{ fontSize: 12, marginBottom: 'var(--s-3)' }}
              >
                Average progress:{' '}
                <strong style={{ color: 'var(--text)' }}>{site.avg}%</strong>
              </div>

              <div className="stack-sm">
                {site.items.map((p) => {
                  const pct = progressPercent(p.achieved_value, p.target_value);
                  return (
                    <button
                      key={p.id}
                      className="site-project-row"
                      onClick={() => onOpenProject(p.id)}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontWeight: 600,
                            fontSize: 'var(--text-sm)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {p.name}
                        </div>
                        <div className="subtle" style={{ fontSize: 12 }}>
                          {p.category}
                        </div>
                      </div>
                      <Badge tone={statusTone(p.status)} dot={false}>
                        {pct}%
                      </Badge>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   REPORTS PAGE
   ========================================================= */

function ReportsPage({ token }) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiFetch('/dashboard/summary', { token })
      .then((data) => {
        if (!cancelled) setSummary(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const stats = summary?.statistics ?? {};
  const categories = summary?.categoryAnalytics ?? [];

  const statusRows = [
    { label: 'Ongoing', value: stats.activeProjects ?? 0, color: 'var(--brand)' },
    { label: 'Completed', value: stats.completedProjects ?? 0, color: 'var(--success)' },
    { label: 'Planned', value: stats.plannedProjects ?? 0, color: '#667085' },
    { label: 'On hold', value: stats.onHoldProjects ?? 0, color: 'var(--warning)' },
    { label: 'Delayed', value: stats.delayedProjects ?? 0, color: 'var(--danger)' },
  ];

  const copySummary = async () => {
    const lines = [
      'TerraSync Impact Summary',
      `Total projects: ${stats.totalProjects ?? 0}`,
      `Active: ${stats.activeProjects ?? 0}`,
      `Completed: ${stats.completedProjects ?? 0}`,
      `Delayed: ${stats.delayedProjects ?? 0}`,
      `Average progress: ${stats.averageProgress ?? 0}%`,
      '',
      'By category:',
      ...categories.map(
        (c) =>
          `- ${c.category}: ${c.project_count} projects (avg ${Number(
            c.average_progress ?? 0
          ).toFixed(1)}%)`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className="page animate-in">
      <PageHeader
        eyebrow="Overview"
        title="Reports"
        subtitle="Summary of restoration impact across all sites."
        action={
          <>
            <button className="btn btn--ghost" onClick={copySummary}>
              <Copy size={15} /> {copied ? 'Copied!' : 'Copy summary'}
            </button>
            <button className="btn" onClick={() => window.print()}>
              <Printer size={15} /> Print / PDF
            </button>
          </>
        }
      />

      {error && <div className="callout callout--danger">{error}</div>}

      {loading ? (
        <Skeleton height={220} radius={14} />
      ) : (
        <div className="stack-lg">
          <div className="stat-grid">
            <div className="card stat-card">
              <div className="card__label">Total Projects</div>
              <div className="card__value">{stats.totalProjects ?? 0}</div>
            </div>
            <div className="card stat-card">
              <div className="card__label">Active</div>
              <div className="card__value">{stats.activeProjects ?? 0}</div>
            </div>
            <div className="card stat-card">
              <div className="card__label">Completed</div>
              <div className="card__value">{stats.completedProjects ?? 0}</div>
            </div>
            <div className="card stat-card">
              <div className="card__label">Average Progress</div>
              <div className="card__value">{stats.averageProgress ?? 0}%</div>
            </div>
          </div>

          <div className="card">
            <div className="card__label">Status</div>
            <h3 style={{ marginTop: 4, marginBottom: 'var(--s-4)' }}>
              Project status breakdown
            </h3>
            <div className="stack">
              {statusRows.map((row) => {
                const total = Math.max(1, stats.totalProjects ?? 1);
                const width = Math.min(
                  100,
                  Math.round((row.value / total) * 100)
                );
                return (
                  <div key={row.label}>
                    <div
                      className="cluster cluster-sm"
                      style={{
                        justifyContent: 'space-between',
                        marginBottom: 4,
                        fontSize: 13,
                      }}
                    >
                      <span style={{ fontWeight: 500 }}>{row.label}</span>
                      <span
                        className="subtle"
                        style={{ fontVariantNumeric: 'tabular-nums' }}
                      >
                        {row.value}
                      </span>
                    </div>
                    <div className="progress-track" style={{ height: 6 }}>
                      <div
                        className="progress-fill"
                        style={{ width: `${width}%`, background: row.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card">
            <div className="card__label">Categories</div>
            <h3 style={{ marginTop: 4, marginBottom: 'var(--s-3)' }}>
              Category breakdown
            </h3>
            {categories.length === 0 ? (
              <p className="muted">No category data available.</p>
            ) : (
              <div>
                <div className="report-row report-row--head">
                  <span>Category</span>
                  <span style={{ textAlign: 'right' }}>Projects</span>
                  <span style={{ textAlign: 'right' }}>Avg progress</span>
                </div>
                {categories.map((c) => (
                  <div key={c.category} className="report-row">
                    <span style={{ fontWeight: 500 }}>{c.category}</span>
                    <span
                      style={{
                        textAlign: 'right',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {c.project_count}
                    </span>
                    <span
                      style={{
                        textAlign: 'right',
                        fontWeight: 600,
                        color: 'var(--brand)',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {Number(c.average_progress ?? 0).toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================
   APP ROOT
   ========================================================= */

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  });

  const [page, setPage] = useState('dashboard');
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [projectsStatus, setProjectsStatus] = useState('all');

  const handleAuthenticated = (t, u) => {
    localStorage.setItem('token', t);
    localStorage.setItem('user', JSON.stringify(u));
    setToken(t);
    setUser(u);
    setPage('dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    setPage('dashboard');
  };

  const navigate = (id, options = {}) => {
    const nextPage = id === 'sites' ? 'maps' : id;

    if (nextPage === 'projects') {
      const nextStatus = options?.status || 'all';
      setProjectsStatus(nextStatus);
      try {
        window.sessionStorage.setItem('terrasync:projectsStatus', nextStatus);
      } catch {
        // ignore storage errors
      }
    }

    if (nextPage !== 'evidence' && nextPage !== 'maps') {
      setSelectedProjectId(null);
    }

    setPage(nextPage);
  };

  useEffect(() => {
    const handleCustomNavigate = (event) => {
      const detail = event?.detail || {};
      if (detail.page) {
        navigate(detail.page, { status: detail.status });
      }
    };

    window.addEventListener('terrasync:navigate', handleCustomNavigate);
    return () =>
      window.removeEventListener('terrasync:navigate', handleCustomNavigate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openProject = () => {
    setPage('projects');
  };

  if (!token) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  const activeNav = page === 'project-detail' ? 'projects' : page;

  return (
    <>
      <Navbar
        activePage={activeNav}
        onNavigate={navigate}
        onLogout={handleLogout}
      />

      <main>
        {page === 'dashboard' && (
          <DashboardView
            key={`dash-${refreshKey}`}
            token={token}
            onNavigate={navigate}
          />
        )}

        {page === 'projects' && (
          <Projects
            key={`proj-${refreshKey}-${projectsStatus}`}
            user={user}
            initialStatus={projectsStatus}
          />
        )}

        {(page === 'maps' || page === 'sites') && (
          <div className="page animate-in">
            <ProjectLocationMap key={`map-${refreshKey}`} token={token} />
          </div>
        )}

        {page === 'evidence' && (
          <div className="page animate-in">
            <ProjectEvidence
              key={`evidence-${refreshKey}-${selectedProjectId || 'all'}`}
              projectId={selectedProjectId}
            />
          </div>
        )}

        {page === 'reports' && (
          <Reports
            key={`reports-${refreshKey}`}
            token={token}
            onNavigate={navigate}
            onSelectProject={(id) => setSelectedProjectId(id)}
          />
        )}
      </main>
    </>
  );
}