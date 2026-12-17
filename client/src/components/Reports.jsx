import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Printer,
  Copy,
  Download,
  RefreshCw,
  FolderKanban,
  CheckCircle2,
  IndianRupee,
  FileCheck2,
  MapPin,
  Camera,
  FileText,
  SlidersHorizontal,
  ArrowUpRight,
  Filter,
  RotateCcw,
  Sun,
  ChevronDown,
  Check,
} from 'lucide-react';
import Badge from './Badge.jsx';
import Skeleton from './Skeleton.jsx';
import { dashboardApi, projectsApi } from '../services/api';
import './Reports.css';

const EVIDENCE_STORAGE_KEY = 'terrasync_project_evidence_store_v1';

const BENGALURU_SECTORS = [
  { key: 'yelahanka', label: 'Yelahanka', sector: 'North Bengaluru' },
  { key: 'jakkur', label: 'Jakkur Lake', sector: 'North Bengaluru' },
  { key: 'hebbal', label: 'Hebbal', sector: 'North Bengaluru' },
  { key: 'yeshwanthpur', label: 'Yeshwanthpur', sector: 'North-West Bengaluru' },
  { key: 'malleshwaram', label: 'Malleshwaram', sector: 'North-West Bengaluru' },
  { key: 'rajajinagar', label: 'Rajajinagar', sector: 'West Bengaluru' },
  { key: 'vijayanagar', label: 'Vijayanagar', sector: 'West Bengaluru' },
  { key: 'kengeri', label: 'Kengeri', sector: 'South-West Bengaluru' },
  { key: 'cubbon', label: 'Cubbon Park', sector: 'Central Bengaluru' },
  { key: 'mg road', label: 'MG Road', sector: 'Central Bengaluru' },
  { key: 'lalbagh', label: 'Lalbagh', sector: 'Central Bengaluru' },
  { key: 'jayanagar', label: 'Jayanagar', sector: 'South Bengaluru' },
  { key: 'jp nagar', label: 'JP Nagar', sector: 'South Bengaluru' },
  { key: 'btm', label: 'BTM Layout', sector: 'South Bengaluru' },
  { key: 'madiwala', label: 'Madiwala', sector: 'South-East Bengaluru' },
  { key: 'bannerghatta', label: 'Bannerghatta', sector: 'South Bengaluru' },
  { key: 'electronic city', label: 'Electronic City', sector: 'South Bengaluru' },
  { key: 'indiranagar', label: 'Indiranagar', sector: 'East Bengaluru' },
  { key: 'kr puram', label: 'KR Puram', sector: 'East Bengaluru' },
  { key: 'marathahalli', label: 'Marathahalli', sector: 'East Bengaluru' },
  { key: 'bellandur', label: 'Bellandur', sector: 'South-East Bengaluru' },
  { key: 'whitefield', label: 'Whitefield', sector: 'East Bengaluru' },
  { key: 'varthur', label: 'Varthur', sector: 'East Bengaluru' },
  { key: 'hoskote', label: 'Hoskote', sector: 'East Bengaluru Periphery' },
];

function resolveSectorInfo(project) {
  const combined = `${project.location || ''} ${project.name || ''}`.toLowerCase();
  const matched = BENGALURU_SECTORS.find((p) => combined.includes(p.key));
  if (matched) {
    return { locality: matched.label, sector: matched.sector };
  }
  const firstPart = String(project.location || 'Bengaluru')
    .split(',')[0]
    .trim();
  return {
    locality: firstPart || 'Bengaluru',
    sector: 'Bengaluru Metro',
  };
}

function isProjectDelayed(project) {
  if (!project || project.status === 'completed' || !project.end_date) return false;
  const endDate = new Date(project.end_date);
  if (Number.isNaN(endDate.getTime())) return false;
  const today = new Date();
  endDate.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  return endDate < today;
}

function calcProgress(project) {
  const target = Number(project.target_value) || 0;
  const achieved = Number(project.achieved_value) || 0;
  if (target <= 0) return project.status === 'completed' ? 100 : 0;
  return Math.min(100, Math.round((achieved / target) * 1000) / 10);
}

function formatINR(val) {
  const num = Number(val) || 0;
  return `₹${num.toLocaleString('en-IN')}`;
}

function formatDate(d) {
  if (!d) return '—';
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return String(d);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function readEvidenceStore() {
  try {
    const raw = localStorage.getItem(EVIDENCE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function CustomFilterSelect({
  value,
  onChange,
  options,
  ariaLabel,
  theme = 'emerald',
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const selected = options.find((o) => o.value === value) || options[0];

  return (
    <div
      ref={wrapRef}
      className={`ts-cselect ts-cselect--${theme} ${open ? 'is-open' : ''}`}
    >
      <button
        type="button"
        className="ts-cselect__trigger"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
      >
        <span className="ts-cselect__value">
          <span
            className="ts-cselect__dot"
            style={{ background: selected?.color || undefined }}
          />
          {selected?.label}
        </span>
        <ChevronDown size={16} className="ts-cselect__chevron" />
      </button>

      {open && (
        <ul className="ts-cselect__menu" role="listbox" aria-label={ariaLabel}>
          {options.map((opt) => {
            const isActive = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={isActive}>
                <button
                  type="button"
                  className={`ts-cselect__option ${isActive ? 'is-active' : ''}`}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                >
                  <span className="ts-cselect__opt-left">
                    <span
                      className="ts-cselect__dot"
                      style={{ background: opt.color || undefined }}
                    />
                    <span>{opt.label}</span>
                  </span>
                  {isActive && <Check size={15} strokeWidth={2.8} />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function Reports({ token, onNavigate, onSelectProject }) {
  const [summary, setSummary] = useState(null);
  const [projects, setProjects] = useState([]);
  const [evidenceStore, setEvidenceStore] = useState(() => readEvidenceStore());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sectorFilter, setSectorFilter] = useState('all');

  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const loadReportData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      setEvidenceStore(readEvidenceStore());

      const [summaryRes, projectsRes] = await Promise.allSettled([
        dashboardApi.getSummary(token),
        projectsApi.getAll(token),
      ]);

      if (summaryRes.status === 'fulfilled') {
        const raw = summaryRes.value;
        setSummary(raw?.statistics ? raw : raw?.data || raw);
      }

      if (projectsRes.status === 'fulfilled') {
        const list = Array.isArray(projectsRes.value)
          ? projectsRes.value
          : projectsRes.value?.projects || [];
        setProjects(list);
      } else if (summaryRes.status !== 'fulfilled') {
        throw new Error(
          projectsRes.reason?.message || 'Failed to load report analytics'
        );
      }
    } catch (err) {
      setError(err.message || 'Unable to fetch report data');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadReportData();
  }, [loadReportData]);

  useEffect(() => {
    const syncEvidence = () => setEvidenceStore(readEvidenceStore());
    window.addEventListener('storage', syncEvidence);
    window.addEventListener('focus', syncEvidence);
    return () => {
      window.removeEventListener('storage', syncEvidence);
      window.removeEventListener('focus', syncEvidence);
    };
  }, []);

  const enrichedProjects = useMemo(() => {
    return projects.map((p) => {
      const progress = calcProgress(p);
      const delayed = isProjectDelayed(p);
      const { locality, sector } = resolveSectorInfo(p);
      const bucket = evidenceStore[String(p.id)] || {};

      const photoCount = Array.isArray(bucket.photos) ? bucket.photos.length : 0;
      const docCount = Array.isArray(bucket.docs) ? bucket.docs.length : 0;
      const completionCount = Array.isArray(bucket.completionItems)
        ? bucket.completionItems.length
        : 0;
      const baCount = Array.isArray(bucket.beforeAfterPairs)
        ? bucket.beforeAfterPairs.length
        : 0;
      const totalEvidence = photoCount + docCount + completionCount + baCount;

      return {
        ...p,
        progress,
        delayed,
        locality,
        sector,
        evidence: {
          photos: photoCount,
          docs: docCount,
          completion: completionCount,
          beforeAfter: baCount,
          total: totalEvidence,
          hasAny: totalEvidence > 0,
        },
      };
    });
  }, [projects, evidenceStore]);

  const filterOptions = useMemo(() => {
    const categories = Array.from(
      new Set(enrichedProjects.map((p) => p.category).filter(Boolean))
    ).sort();
    const sectors = Array.from(
      new Set(enrichedProjects.map((p) => p.sector).filter(Boolean))
    ).sort();
    return { categories, sectors };
  }, [enrichedProjects]);

  const filteredProjects = useMemo(() => {
    return enrichedProjects.filter((p) => {
      if (statusFilter !== 'all') {
        if (statusFilter === 'delayed' && !p.delayed) return false;
        if (statusFilter !== 'delayed' && p.status !== statusFilter) return false;
      }
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (sectorFilter !== 'all' && p.sector !== sectorFilter) return false;
      return true;
    });
  }, [enrichedProjects, statusFilter, categoryFilter, sectorFilter]);

  const hasFilters =
    statusFilter !== 'all' || categoryFilter !== 'all' || sectorFilter !== 'all';

  const statusOptions = [
    { value: 'all', label: 'All Statuses', color: '#059669' },
    { value: 'ongoing', label: 'Ongoing', color: '#2563eb' },
    { value: 'completed', label: 'Completed', color: '#16a34a' },
    { value: 'planned', label: 'Planned', color: '#7c3aed' },
    { value: 'on_hold', label: 'On Hold', color: '#d97706' },
    { value: 'delayed', label: 'Delayed (Overdue)', color: '#dc2626' },
  ];

  const categoryPalette = ['#4f46e5', '#0284c7', '#16a34a', '#d97706', '#db2777', '#0d9488'];
  const categoryOptions = useMemo(
    () => [
      { value: 'all', label: 'All Categories', color: '#4f46e5' },
      ...filterOptions.categories.map((cat, idx) => ({
        value: cat,
        label: cat,
        color: categoryPalette[idx % categoryPalette.length],
      })),
    ],
    [filterOptions.categories]
  );

  const sectorPalette = ['#0d9488', '#059669', '#0284c7', '#ea580c', '#6366f1'];
  const sectorOptions = useMemo(
    () => [
      { value: 'all', label: 'All Bengaluru Sectors', color: '#0d9488' },
      ...filterOptions.sectors.map((sec, idx) => ({
        value: sec,
        label: sec,
        color: sectorPalette[idx % sectorPalette.length],
      })),
    ],
    [filterOptions.sectors]
  );

  const resetFilters = () => {
    setStatusFilter('all');
    setCategoryFilter('all');
    setSectorFilter('all');
  };

  const kpis = useMemo(() => {
    const stats = summary?.statistics || {};
    if (enrichedProjects.length === 0) {
      return {
        total: stats.totalProjects ?? 0,
        avgProgress: Number(stats.averageProgress ?? 0),
        totalBudget: 0,
        evidenceCoveredCount: 0,
        evidenceCoveragePct: 0,
      };
    }

    const list = filteredProjects;
    const total = list.length;
    const avgProgress =
      total > 0
        ? Math.round(
            (list.reduce((sum, p) => sum + p.progress, 0) / total) * 10
          ) / 10
        : 0;
    const totalBudget = list.reduce(
      (sum, p) => sum + (Number(p.budget) || 0),
      0
    );
    const evidenceCoveredCount = list.filter((p) => p.evidence.hasAny).length;
    const evidenceCoveragePct =
      total > 0 ? Math.round((evidenceCoveredCount / total) * 100) : 0;

    return {
      total,
      avgProgress,
      totalBudget,
      evidenceCoveredCount,
      evidenceCoveragePct,
    };
  }, [enrichedProjects.length, filteredProjects, summary]);

  const categoryBreakdown = useMemo(() => {
    if (filteredProjects.length === 0 && !hasFilters) {
      return (summary?.categoryAnalytics || []).map((c) => ({
        category: c.category,
        project_count: Number(c.project_count || 0),
        average_progress: Number(c.average_progress || 0),
        budget: 0,
        evidenceCount: 0,
      }));
    }

    const map = new Map();
    filteredProjects.forEach((p) => {
      const key = p.category || 'Uncategorized';
      if (!map.has(key)) {
        map.set(key, {
          category: key,
          project_count: 0,
          progressSum: 0,
          budget: 0,
          evidenceCount: 0,
        });
      }
      const row = map.get(key);
      row.project_count += 1;
      row.progressSum += p.progress;
      row.budget += Number(p.budget) || 0;
      row.evidenceCount += p.evidence.total;
    });

    return Array.from(map.values())
      .map((r) => ({
        ...r,
        average_progress:
          r.project_count > 0
            ? Math.round((r.progressSum / r.project_count) * 10) / 10
            : 0,
      }))
      .sort((a, b) => b.project_count - a.project_count);
  }, [filteredProjects, hasFilters, summary]);

  const sectorBreakdown = useMemo(() => {
    const map = new Map();
    filteredProjects.forEach((p) => {
      if (!map.has(p.sector)) {
        map.set(p.sector, {
          sector: p.sector,
          sites: new Set(),
          projects: 0,
          completed: 0,
          budget: 0,
          progressSum: 0,
        });
      }
      const entry = map.get(p.sector);
      entry.sites.add(p.locality);
      entry.projects += 1;
      if (p.status === 'completed') entry.completed += 1;
      entry.budget += Number(p.budget) || 0;
      entry.progressSum += p.progress;
    });

    return Array.from(map.values())
      .map((s) => ({
        sector: s.sector,
        localities: Array.from(s.sites).join(', '),
        projects: s.projects,
        completed: s.completed,
        budget: s.budget,
        avgProgress:
          s.projects > 0
            ? Math.round((s.progressSum / s.projects) * 10) / 10
            : 0,
      }))
      .sort((a, b) => b.projects - a.projects);
  }, [filteredProjects]);

  const jumpToModule = (targetPage, projectId = null) => {
    if (projectId != null && typeof onSelectProject === 'function') {
      onSelectProject(projectId);
    }
    if (typeof onNavigate === 'function') {
      onNavigate(targetPage);
    }
  };

  const copySummary = async () => {
    const lines = [
      'TerraSync Restoration & Impact Report',
      `Generated: ${new Date().toLocaleString('en-IN')}`,
      `Total Projects: ${kpis.total} | Avg Completion: ${kpis.avgProgress}%`,
      `Allocated Budget: ${formatINR(kpis.totalBudget)}`,
      `Evidence Coverage: ${kpis.evidenceCoveragePct}% (${kpis.evidenceCoveredCount} of ${kpis.total} sites documented)`,
      '',
      'Category Breakdown:',
      ...categoryBreakdown.map(
        (c) =>
          `- ${c.category}: ${c.project_count} projects · ${c.average_progress}% avg · ${formatINR(c.budget)}`
      ),
      '',
      'Bengaluru Sector Performance:',
      ...sectorBreakdown.map(
        (s) =>
          `- ${s.sector} (${s.localities}): ${s.projects} projects · ${s.avgProgress}% avg`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      /* clipboard unavailable */
    }
  };

  const exportCsv = () => {
    const headers = [
      'Project Code',
      'Project Name',
      'Category',
      'Status',
      'Locality',
      'Bengaluru Sector',
      'Achieved',
      'Target',
      'Unit',
      'Progress (%)',
      'Budget (INR)',
      'Start Date',
      'End Date',
      'Site Photos',
      'Env Docs',
      'Completion Docs',
      'Before/After Pairs',
    ];

    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

    const rows = filteredProjects.map((p) => [
      `TS-${p.id}`,
      p.name,
      p.category,
      p.status,
      p.locality,
      p.sector,
      p.achieved_value ?? 0,
      p.target_value ?? 0,
      p.unit ?? '',
      p.progress,
      p.budget ?? 0,
      p.start_date ? String(p.start_date).slice(0, 10) : '',
      p.end_date ? String(p.end_date).slice(0, 10) : '',
      p.evidence.photos,
      p.evidence.docs,
      p.evidence.completion,
      p.evidence.beforeAfter,
    ]);

    const csvContent = [headers, ...rows]
      .map((row) => row.map(escapeCsv).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `terrasync-impact-report-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page animate-in ts-reports-root">
      {/* DASHBOARD-STYLE HERO BANNER WITH DIFFERENT NATURE IMAGE */}
      <section className="ts-report-hero">
        <div className="ts-report-hero__bg" aria-hidden="true" />
        <div className="ts-report-hero__content">
          <div className="ts-report-hero__text">
            <h1 className="ts-hero-title">
              Restoration <span className="ts-hero-title-accent">Reports</span>
            </h1>
            <p className="ts-hero-subtitle">
              Real-time restoration impact connected across Projects, Sites Map,
              Dashboard, and Field Evidence.
            </p>
          </div>

          <div className="ts-report-hero__right">
            <div className="ts-report-hero__meta">
              <span className="ts-report-hero__meta-badge">
                <Sun size={14} strokeWidth={2.2} />
                <span>LIVE ANALYTICS</span>
              </span>
              <span className="ts-report-hero__meta-date">{todayLabel}</span>
            </div>

            <div className="ts-report-hero__actions no-print">
              <button
                type="button"
                className="ts-action-pill ts-action-pill--mint"
                onClick={loadReportData}
                title="Sync latest data from Projects, Maps & Evidence"
              >
                <RefreshCw size={14} /> Sync Live
              </button>
              <button
                type="button"
                className="ts-action-pill ts-action-pill--sky"
                onClick={copySummary}
              >
                <Copy size={14} /> {copied ? 'Copied!' : 'Copy summary'}
              </button>
              <button
                type="button"
                className="ts-action-pill ts-action-pill--amber"
                onClick={exportCsv}
                disabled={filteredProjects.length === 0}
              >
                <Download size={14} /> Export CSV
              </button>
              <button
                type="button"
                className="ts-action-pill ts-action-pill--primary"
                onClick={() => window.print()}
              >
                <Printer size={14} /> Print / PDF
              </button>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div
          className="callout callout--danger"
          style={{ marginBottom: 'var(--s-5)' }}
        >
          {error}
        </div>
      )}

      {/* TINTED FILTER SCOPE SECTION */}
      <div className="ts-filter-box no-print">
        <div className="cluster cluster-sm">
          <Filter size={17} color="#059669" />
          <span className="ts-filter-label">Filter Report Scope</span>
          <span className="ts-filter-count">
            Showing {filteredProjects.length} of {enrichedProjects.length} projects
          </span>
        </div>

        <div className="cluster cluster-sm">
          <CustomFilterSelect
            theme="emerald"
            value={statusFilter}
            onChange={setStatusFilter}
            options={statusOptions}
            ariaLabel="Filter report by status"
          />

          <CustomFilterSelect
            theme="indigo"
            value={categoryFilter}
            onChange={setCategoryFilter}
            options={categoryOptions}
            ariaLabel="Filter report by category"
          />

          <CustomFilterSelect
            theme="teal"
            value={sectorFilter}
            onChange={setSectorFilter}
            options={sectorOptions}
            ariaLabel="Filter report by Bengaluru sector"
          />

          {hasFilters && (
            <button
              type="button"
              className="ts-action-pill ts-action-pill--amber"
              onClick={resetFilters}
            >
              <RotateCcw size={13} /> Reset
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="stack-lg">
          <div className="ts-kpi-grid-3">
            <Skeleton height={145} radius={18} />
            <Skeleton height={145} radius={18} />
            <Skeleton height={145} radius={18} />
          </div>
          <Skeleton height={260} radius={18} />
        </div>
      ) : (
        <div className="stack-lg">
          {/* 1. THREE SUMMARY BOXES (STATIC — NO PAGE REDIRECTS) */}
          <div className="ts-kpi-grid-3">
            <div className="ts-kpi-card ts-kpi-card--emerald">
              <div className="ts-kpi-header">
                <span className="ts-kpi-title ts-kpi-title--emerald">
                  Total Projects
                </span>
                <FolderKanban size={20} color="#059669" />
              </div>
              <div className="ts-kpi-number ts-kpi-number--emerald">
                {kpis.total}
              </div>
              <div className="ts-kpi-sub ts-kpi-sub--emerald">
                Avg completion: <span className="ts-mono">{kpis.avgProgress}%</span>
              </div>
            </div>

            <div className="ts-kpi-card ts-kpi-card--amber">
              <div className="ts-kpi-header">
                <span className="ts-kpi-title ts-kpi-title--amber">
                  Allocated Budget
                </span>
                <IndianRupee size={20} color="#d97706" />
              </div>
              <div className="ts-kpi-number ts-mono ts-kpi-number--amber">
                {formatINR(kpis.totalBudget)}
              </div>
              <div className="ts-kpi-sub ts-kpi-sub--amber">
                Active ecological capital committed across restoration zones
              </div>
            </div>

            <div className="ts-kpi-card ts-kpi-card--indigo">
              <div className="ts-kpi-header">
                <span className="ts-kpi-title ts-kpi-title--indigo">
                  Evidence Coverage
                </span>
                <FileCheck2 size={20} color="#4f46e5" />
              </div>
              <div className="ts-kpi-number ts-kpi-number--indigo">
                {kpis.evidenceCoveragePct}%
              </div>
              <div className="ts-kpi-sub ts-kpi-sub--indigo">
                {kpis.evidenceCoveredCount} of {kpis.total} sites documented
              </div>
            </div>
          </div>

          {/* 2. CATEGORIES & BUDGET */}
          <section className="ts-section-card">
            <div className="ts-section-header">
              <div>
                <div className="ts-section-kicker">Categories & Budget</div>
                <h3 className="ts-section-heading">Category breakdown</h3>
              </div>
              <button
                type="button"
                className="ts-jump-btn ts-jump-btn--emerald no-print"
                onClick={() => jumpToModule('projects')}
              >
                Manage Projects <ArrowUpRight size={14} />
              </button>
            </div>

            {categoryBreakdown.length === 0 ? (
              <p className="muted">No category data matches current filters.</p>
            ) : (
              <div className="ts-table-wrap">
                <table className="ts-table ts-table--stacked">
                  <thead>
                    <tr>
                      <th className="ts-text-left">Category</th>
                      <th className="ts-text-right">Sites</th>
                      <th className="ts-text-right">Budget</th>
                      <th className="ts-text-right">Evidence</th>
                      <th className="ts-text-right">Avg %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categoryBreakdown.map((c) => (
                      <tr key={c.category}>
                        <td data-label="Category" className="ts-cell-head">
                          <span className="ts-category-pill">{c.category}</span>
                        </td>
                        <td data-label="Sites" className="ts-mono ts-text-right">
                          {c.project_count}
                        </td>
                        <td
                          data-label="Budget"
                          className="ts-mono ts-text-right"
                          style={{ fontWeight: 600 }}
                        >
                          {formatINR(c.budget)}
                        </td>
                        <td data-label="Evidence" className="ts-mono ts-text-right">
                          {c.evidenceCount}
                        </td>
                        <td
                          data-label="Avg %"
                          className="ts-mono ts-text-right ts-progress-pct"
                        >
                          {Number(c.average_progress ?? 0).toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* 3. BENGALURU REGIONAL ATLAS ROLLUP */}
          <section className="ts-section-card">
            <div className="ts-section-header">
              <div>
                <div className="ts-section-kicker">
                  Geographic Atlas · Sites Map
                </div>
                <h3 className="ts-section-heading">
                  Bengaluru sector performance
                </h3>
              </div>
              <button
                type="button"
                className="ts-jump-btn ts-jump-btn--teal no-print"
                onClick={() => jumpToModule('sites')}
              >
                <MapPin size={14} /> Open Sites Map <ArrowUpRight size={14} />
              </button>
            </div>

            {sectorBreakdown.length === 0 ? (
              <p className="muted">No regional sites available.</p>
            ) : (
              <div className="ts-table-wrap">
                <table className="ts-table ts-table--stacked">
                  <thead>
                    <tr>
                      <th className="ts-text-left">Bengaluru Sector</th>
                      <th className="ts-text-left">Active Localities</th>
                      <th className="ts-text-right">Projects</th>
                      <th className="ts-text-right">Completed</th>
                      <th className="ts-text-right">Budget</th>
                      <th className="ts-text-right">Avg Progress</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sectorBreakdown.map((sec) => (
                      <tr key={sec.sector}>
                        <td data-label="Bengaluru Sector" className="ts-cell-head">
                          <span className="ts-sector-pill">{sec.sector}</span>
                        </td>
                        <td
                          data-label="Active Localities"
                          style={{ color: '#334155', fontWeight: 500 }}
                        >
                          {sec.localities}
                        </td>
                        <td data-label="Projects" className="ts-mono ts-text-right">
                          {sec.projects}
                        </td>
                        <td data-label="Completed" className="ts-mono ts-text-right">
                          {sec.completed}
                        </td>
                        <td
                          data-label="Budget"
                          className="ts-mono ts-text-right"
                          style={{ fontWeight: 600 }}
                        >
                          {formatINR(sec.budget)}
                        </td>
                        <td
                          data-label="Avg Progress"
                          className="ts-mono ts-text-right"
                          style={{ fontWeight: 700, color: '#0d9488' }}
                        >
                          {sec.avgProgress}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* 4. PROJECT IMPACT & EVIDENCE AUDIT REGISTER */}
          <section className="ts-section-card">
            <div className="ts-section-header">
              <div>
                <div className="ts-section-kicker">
                  Field Verification · Connected to Evidence & Projects
                </div>
                <h3 className="ts-section-heading">
                  Project impact & evidence audit register
                </h3>
              </div>
              <button
                type="button"
                className="ts-jump-btn ts-jump-btn--indigo no-print"
                onClick={() => jumpToModule('evidence')}
              >
                <Camera size={14} /> Upload Evidence <ArrowUpRight size={14} />
              </button>
            </div>

            {filteredProjects.length === 0 ? (
              <p className="muted">No projects match the active filters.</p>
            ) : (
              <div className="ts-table-wrap">
                <table className="ts-table ts-table--stacked">
                  <thead>
                    <tr>
                      <th className="ts-text-left">Project</th>
                      <th className="ts-text-left">Site / Sector</th>
                      <th className="ts-text-left">Status</th>
                      <th className="ts-text-right">Impact Progress</th>
                      <th className="ts-text-right">Budget</th>
                      <th className="ts-text-center">
                        Evidence (Photos / Docs / Comp / B&A)
                      </th>
                      <th className="ts-text-right no-print">Quick Jump</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProjects.map((p) => {
                      const missingCompletionProof =
                        p.status === 'completed' && p.evidence.completion === 0;

                      return (
                        <tr key={p.id}>
                          <td data-label="Project" className="ts-cell-head">
                            <div className="ts-cell-val">
                              <div className="ts-project-title">
                                <span className="ts-mono ts-project-code">
                                  TS-{p.id}
                                </span>
                                {p.name}
                              </div>
                              <div className="ts-project-meta">
                                {p.category} · Due{' '}
                                <span className="ts-mono">
                                  {formatDate(p.end_date)}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td data-label="Site / Sector">
                            <div className="ts-cell-val">
                              <div className="ts-site-locality">{p.locality}</div>
                              <div className="ts-site-sector">{p.sector}</div>
                            </div>
                          </td>

                          <td data-label="Status">
                            <div
                              className="cluster cluster-sm ts-cell-val"
                              style={{ gap: 4 }}
                            >
                              <Badge
                                tone={
                                  p.status === 'completed'
                                    ? 'success'
                                    : p.status === 'ongoing'
                                    ? 'brand'
                                    : p.status === 'on_hold'
                                    ? 'warning'
                                    : 'neutral'
                                }
                              >
                                {String(p.status || 'planned').replace('_', ' ')}
                              </Badge>
                              {p.delayed && <Badge tone="danger">Delayed</Badge>}
                            </div>
                          </td>

                          <td data-label="Impact Progress" className="ts-text-right">
                            <div className="ts-cell-val">
                              <div className="ts-mono ts-progress-pct">
                                {p.progress}%
                              </div>
                              <div className="ts-mono ts-progress-sub">
                                {Number(p.achieved_value || 0).toLocaleString()} /{' '}
                                {Number(p.target_value || 0).toLocaleString()}{' '}
                                {p.unit}
                              </div>
                            </div>
                          </td>

                          <td
                            data-label="Budget"
                            className="ts-mono ts-text-right"
                            style={{ fontWeight: 600 }}
                          >
                            {formatINR(p.budget)}
                          </td>

                          <td data-label="Evidence" className="ts-text-center">
                            <div className="ts-cell-val">
                              <div className="ts-mono ts-evidence-counts">
                                <span title="Site Photographs">
                                  <Camera size={12} /> {p.evidence.photos}
                                </span>
                                <span>·</span>
                                <span title="Environmental Documents">
                                  <FileText size={12} /> {p.evidence.docs}
                                </span>
                                <span>·</span>
                                <span title="Completion Evidence">
                                  <CheckCircle2 size={12} /> {p.evidence.completion}
                                </span>
                                <span>·</span>
                                <span title="Before & After Comparisons">
                                  <SlidersHorizontal size={12} />{' '}
                                  {p.evidence.beforeAfter}
                                </span>
                              </div>
                              {missingCompletionProof && (
                                <div className="ts-evidence-warning">
                                  Missing completion sign-off doc
                                </div>
                              )}
                            </div>
                          </td>

                          <td
                            data-label="Quick Jump"
                            className="ts-text-right ts-cell-actions no-print"
                          >
                            <div
                              className="cluster cluster-sm ts-cell-val"
                              style={{ justifyContent: 'flex-end', gap: 6 }}
                            >
                              <button
                                type="button"
                                className="ts-row-link ts-row-link--evidence"
                                onClick={() => jumpToModule('evidence', p.id)}
                                title="Open project in Evidence repository"
                              >
                                Evidence
                              </button>
                              <button
                                type="button"
                                className="ts-row-link ts-row-link--map"
                                onClick={() => jumpToModule('sites', p.id)}
                                title="View site pin on Bengaluru Map"
                              >
                                Map
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
