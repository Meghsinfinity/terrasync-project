import { useEffect, useMemo, useState } from 'react';
import { FolderKanban, Activity, CheckCircle, Clock } from 'lucide-react';
import PageHeader from './PageHeader.jsx';
import StatCard from './StatCard.jsx';
import CategoryBarChart from './charts/CategoryBarChart.jsx';
import ProjectStatusPieChart from './charts/ProjectStatusPieChart.jsx';
import AuditActivityLog from './AuditActivityLog.jsx';

const API_BASE =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

async function apiRequest(path, { token, ...options } = {}) {
  const t = token ?? localStorage.getItem('token');

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(t ? { Authorization: `Bearer ${t}` } : {}),
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.message || `Request failed (${res.status})`);
  }

  return res.json();
}

function unwrapArray(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.projects)) return payload.projects;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.projects)) return payload.data.projects;
  if (Array.isArray(payload?.items)) return payload.items;
  return [];
}

export default function Dashboard({ onNavigate, token }) {
  const [summary, setSummary] = useState(null);
  const [allProjects, setAllProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        setLoading(true);
        setError('');

        const [summaryRes, projectsRes] = await Promise.allSettled([
          apiRequest('/dashboard/summary', { token }),
          apiRequest('/projects', { token }),
        ]);

        if (summaryRes.status !== 'fulfilled') {
          throw new Error(
            summaryRes.reason?.message || 'Failed to load dashboard summary'
          );
        }

        if (!active) return;

        const rawSummary = summaryRes.value;
        const resolvedSummary =
          rawSummary?.statistics
            ? rawSummary
            : rawSummary?.data?.statistics
            ? rawSummary.data
            : rawSummary;

        setSummary(resolvedSummary);

        if (projectsRes.status === 'fulfilled') {
          setAllProjects(unwrapArray(projectsRes.value));
        }
      } catch (err) {
        if (active) setError(err.message || 'Failed to load dashboard');
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [token]);

  const stats = summary?.statistics || {};
  const categoryData =
    summary?.categoryAnalytics || summary?.category_analytics || [];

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

  if (loading) {
    return (
      <div className="page">
        <div className="card" style={{ padding: 24 }}>
          Loading analytics...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page">
        <div className="card" style={{ padding: 24, color: '#9f1239' }}>
          {error}
        </div>
      </div>
    );
  }

  if (!summary) return null;

  const auditLogs =
    summary.auditLogs ||
    summary.audit_logs ||
    summary.auditTrail ||
    summary.recentActivity ||
    [];

  const projects =
    allProjects.length > 0
      ? allProjects
      : summary.projects ||
        summary.recentProjects ||
        summary.recent_projects ||
        summary.activeProjectsList ||
        [];

  return (
    <div className="page">
      <PageHeader
        title="Habitat & Land Recovery"
        subtitle="Track reforestation, soil health, and ecological milestones across every active site."
      />

      <section className="stat-grid">
        <StatCard
          variant="total"
          label="Total Projects"
          value={stats.totalProjects ?? 0}
          icon={FolderKanban}
          onNavigate={onNavigate}
        />

        <StatCard
          variant="active"
          label="Active"
          value={stats.activeProjects ?? 0}
          icon={Activity}
          onNavigate={onNavigate}
        />

        <StatCard
          variant="completed"
          label="Completed"
          value={stats.completedProjects ?? 0}
          icon={CheckCircle}
          onNavigate={onNavigate}
        />

        <StatCard
          variant="delayed"
          label="Delayed"
          value={stats.delayedProjects ?? 0}
          icon={Clock}
          onNavigate={onNavigate}
        />
      </section>

      <section className="section charts-grid">
        <article className="card">
          <div
            className="cluster"
            style={{ justifyContent: 'space-between', marginBottom: 12 }}
          >
            <h2>PROJECTS BY CATEGORY</h2>
            <span className="chart-legend-pill">
              {stats.totalProjects ?? 0} Total
            </span>
          </div>

          <CategoryBarChart data={categoryData} height={265} />
        </article>

        <article className="card">
          <div
            className="cluster"
            style={{ justifyContent: 'space-between', marginBottom: 12 }}
          >
            <h2>PROJECTS BY STATUS</h2>
            <span className="chart-legend-pill">Live Forecast</span>
          </div>

          <ProjectStatusPieChart data={statusData} height={265} />
        </article>

        
      </section>

      <AuditActivityLog auditLogs={auditLogs} projects={projects} />
    </div>
  );
}