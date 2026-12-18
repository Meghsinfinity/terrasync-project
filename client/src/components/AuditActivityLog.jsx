import { useMemo, useState } from 'react';
import {
  ShieldCheck,
  Search,
  TrendingUp,
  UserPlus,
  RefreshCw,
  ArrowRight,
} from 'lucide-react';
import './AuditActivityLog.css';

function relativeTime(timestamp) {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '';
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function formatDateTime(timestamp) {
  if (!timestamp) return '—';
  const d = new Date(timestamp);
  if (Number.isNaN(d.getTime())) return String(timestamp);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getPerformerName(log) {
  const candidates = [
    log.performed_by_name,
    log.updated_by_name,
    log.created_by_name,
    log.user_name,
    log.performed_by,
    log.updated_by,
  ];
  for (const c of candidates) {
    if (c === null || c === undefined) continue;
    const str = String(c).trim();
    if (!str) continue;
    if (/^\d+$/.test(str)) continue;
    if (str.startsWith('#')) continue;
    return str;
  }
  return 'Unknown User';
}

function getActionType(log) {
  const raw = String(log.action_type || '').toLowerCase();
  if (raw === 'created') return 'created';
  if (raw === 'status_changed' || raw === 'status changed') return 'status_changed';
  if (raw === 'progress_updated' || raw === 'progress updated') return 'progress_updated';

  const remarks = String(log.remarks || '').toLowerCase();
  if (remarks.startsWith('status:')) return 'status_changed';
  if (log.previous_value != null || log.new_value != null) return 'progress_updated';
  return 'created';
}

function parseStatusChange(remarks) {
  const text = String(remarks || '');
  const match = text.match(/Status:\s*(.+?)\s*→\s*(.+)/i);
  if (match) {
    return { from: match[1].trim(), to: match[2].trim() };
  }
  return { from: '—', to: '—' };
}

export default function AuditActivityLog({ auditLogs = [], projects = [] }) {
  const [activeFilter, setActiveFilter] = useState('all');
  const [search, setSearch] = useState('');

  const projectById = useMemo(() => {
    const map = new Map();
    projects.forEach((p) => map.set(String(p.id), p));
    return map;
  }, [projects]);

  const enriched = useMemo(() => {
    return auditLogs.map((log) => {
      const project = projectById.get(String(log.project_id)) || {};
      const actionType = getActionType(log);
      const targetValue = Number(log.target_value ?? project.target_value ?? 0);
      const newValue = log.new_value != null ? Number(log.new_value) : null;
      const percentage =
        targetValue > 0 && newValue != null
          ? Math.round((newValue / targetValue) * 1000) / 10
          : null;

      return {
        ...log,
        actionType,
        projectName: log.project_name || project.name || `Project #${log.project_id}`,
        category: log.category || project.category || 'General',
        unit: log.unit || project.unit || '',
        performerName: getPerformerName(log),
        percentage,
      };
    });
  }, [auditLogs, projectById]);

  const counts = useMemo(() => {
    return {
      all: enriched.length,
      created: enriched.filter((l) => l.actionType === 'created').length,
      progress_updated: enriched.filter((l) => l.actionType === 'progress_updated').length,
      status_changed: enriched.filter((l) => l.actionType === 'status_changed').length,
    };
  }, [enriched]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enriched
      .filter((log) => {
        if (activeFilter !== 'all' && log.actionType !== activeFilter) return false;
        if (!q) return true;
        return (
          log.projectName.toLowerCase().includes(q) ||
          log.category.toLowerCase().includes(q) ||
          log.performerName.toLowerCase().includes(q) ||
          String(log.remarks || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [enriched, activeFilter, search]);

  return (
    <section className="audit-card">
      <header className="audit-header">
        <div className="audit-title-row">
          <ShieldCheck size={22} className="audit-shield" />
          <h2>AUDIT TRAIL &amp; ACCOUNTABILITY</h2>
        </div>
        <p className="audit-subtitle">
          Track project creation, progress updates, category, status, and timestamps across Admin,
          Manager, and Viewer roles.
        </p>
      </header>

      <div className="audit-toolbar">
        <div className="audit-filters">
          {[
            { key: 'all', label: 'All Activity', count: counts.all },
            { key: 'created', label: 'Created', count: counts.created },
            { key: 'progress_updated', label: 'Progress Updated', count: counts.progress_updated },
            { key: 'status_changed', label: 'Status Changed', count: counts.status_changed },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`audit-filter-chip ${activeFilter === tab.key ? 'is-active' : ''}`}
              onClick={() => setActiveFilter(tab.key)}
            >
              <span>{tab.label}</span>
              <span className="audit-filter-count">{tab.count}</span>
            </button>
          ))}
        </div>

        <div className="audit-search">
          <Search size={15} />
          <input
            type="text"
            placeholder="Search project, category, actor..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="audit-table-wrap">
        <table className="audit-table">
          <thead>
            <tr>
              <th>PROJECT</th>
              <th>CATEGORY</th>
              <th>PERFORMED BY</th>
              <th>UPDATES</th>
              <th>TIMESTAMP</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr className="audit-empty-row">
                <td colSpan={5} className="audit-empty">
                  No audit activity found for this filter.
                </td>
              </tr>
            ) : (
              filtered.map((log, idx) => (
                <tr key={`${log.action_type}-${log.project_id}-${log.timestamp}-${idx}`}>
                  <td data-label="Project" className="audit-project">
                    {log.projectName}
                  </td>
                  <td data-label="Category">
                    <span className="audit-category-pill">{log.category}</span>
                  </td>
                  <td data-label="Performed By" className="audit-performer">
                    {log.performerName}
                  </td>
                  <td data-label="Updates">
                    <div className="audit-updates-cell">
                      {log.actionType === 'created' && (
                        <span className="audit-action-badge audit-action-badge--created">
                          <UserPlus size={13} /> Created
                        </span>
                      )}

                      {log.actionType === 'progress_updated' && (
                        <>
                          <span className="audit-action-badge audit-action-badge--progress">
                            <TrendingUp size={13} /> Progress Updated
                          </span>
                          {log.new_value != null && (
                            <span className="audit-value-pill">
                              {log.previous_value ?? 0} / {log.new_value} {log.unit}
                            </span>
                          )}
                          {log.percentage != null && (
                            <span className="audit-percent-pill">{log.percentage}%</span>
                          )}
                        </>
                      )}

                      {log.actionType === 'status_changed' && (() => {
                        const { from, to } = parseStatusChange(log.remarks);
                        return (
                          <>
                            <span className="audit-action-badge audit-action-badge--status">
                              <RefreshCw size={13} /> Status Changed
                            </span>
                            <span className="audit-status-transition">
                              <span className="audit-status-from">{from}</span>
                              <ArrowRight size={12} />
                              <span className="audit-status-to">{to}</span>
                            </span>
                          </>
                        );
                      })()}
                    </div>
                  </td>
                  <td data-label="Timestamp">
                    <div className="audit-timestamp">
                      <strong>{formatDateTime(log.timestamp)}</strong>
                      <span>{relativeTime(log.timestamp)}</span>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}