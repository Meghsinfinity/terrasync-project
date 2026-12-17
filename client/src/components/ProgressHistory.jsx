import { useEffect, useState, useCallback } from 'react';
import {
  History as HistoryIcon,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  TrendingUp,
  Calendar,
  User,
  AlertCircle,
  Sparkles,
  CheckCircle2,
  Target,
  ArrowRight,
  Pencil,
} from 'lucide-react';
import * as apiModule from '../services/api';
import './ProgressHistory.css';

const apiRequest =
  apiModule.apiRequest || apiModule.apiFetch || apiModule.default;

const LOCAL_KEY = (id) => `terrasync:project-history:${id}`;

function formatWhen(v) {
  if (!v) return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatNum(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return '0';
  return num.toLocaleString('en-IN');
}

function formatPct(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return '0%';
  const rounded = Math.round(num * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)}%`;
}

function calcPct(achieved, target) {
  const a = Number(achieved);
  const t = Number(target);
  if (!Number.isFinite(a) || !Number.isFinite(t) || t <= 0) return null;
  return Math.round((a / t) * 1000) / 10;
}

function pickFirstString(...vals) {
  for (const v of vals) {
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return '';
}

/* Parse "Updated: Achieved: 300 → 310; Target: 800 → 900" into structured changes */
function parseChangesFromRemark(remark) {
  if (!remark || typeof remark !== 'string') return [];
  const text = remark.trim();
  if (!text.includes('→') && !/^updated:/i.test(text)) return [];

  const body = text.replace(/^updated:\s*/i, '');
  const parts = body
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);

  const changes = [];
  parts.forEach((part) => {
    const arrowIdx = part.indexOf('→');
    if (arrowIdx === -1) return;
    const left = part.slice(0, arrowIdx).trim();
    const right = part.slice(arrowIdx + 1).trim();
    const colonIdx = left.indexOf(':');
    const field = colonIdx > 0 ? left.slice(0, colonIdx).trim() : 'Changed';
    const from = colonIdx > 0 ? left.slice(colonIdx + 1).trim() : left;
    const to = right;

    const clean = (s) => s.replace(/^["']|["']$/g, '').trim();
    const fromClean = clean(from);
    const toClean = clean(to);

    let delta = null;
    if (field.toLowerCase().includes('achieved')) {
      const nf = Number(fromClean.replace(/[^0-9.-]/g, ''));
      const nt = Number(toClean.replace(/[^0-9.-]/g, ''));
      if (Number.isFinite(nf) && Number.isFinite(nt)) {
        delta = nt - nf;
      }
    }

    changes.push({
      field,
      from: fromClean,
      to: toClean,
      delta,
    });
  });

  return changes;
}

function normalizeList(data) {
  if (!data) return [];
  let raw = Array.isArray(data)
    ? data
    : data.history ||
      data.progress_history ||
      data.progressHistory ||
      data.remarks ||
      data.timeline ||
      data.items ||
      [];

  if (typeof raw === 'string') raw = [{ remark: raw }];
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item, idx) => {
      if (typeof item === 'string') {
        return {
          id: `s-${idx}`,
          date: null,
          remark: item,
          user: '',
          achieved: null,
          target: null,
          prevAchieved: null,
          prevTarget: null,
          unit: '',
          status: '',
          changes: parseChangesFromRemark(item),
        };
      }

      const remark = pickFirstString(
        item.remarks,
        item.remark,
        item.note,
        item.message,
        item.description,
        item.change_summary,
        item.summary
      );

      const date =
        item.created_at ||
        item.date ||
        item.updated_at ||
        item.timestamp ||
        item.logged_at ||
        item.at ||
        null;

      const user = pickFirstString(
        item.user_name,
        item.userName,
        item.updated_by_name,
        item.performed_by_name,
        item.actor_name,
        item.user,
        item.updated_by,
        item.created_by
      );

      const achieved =
        item.achieved ??
        item.achieved_value ??
        item.current ??
        item.new_value ??
        null;

      const target =
        item.target ??
        item.target_value ??
        item.goal ??
        null;

      const prevAchieved =
        item.prevAchieved ??
        item.previous_achieved ??
        item.previous_achieved_value ??
        item.old_achieved ??
        (item.old_value != null && /^\d+(\.\d+)?$/.test(String(item.old_value))
          ? Number(item.old_value)
          : null);

      const prevTarget =
        item.prevTarget ??
        item.previous_target ??
        item.previous_target_value ??
        null;

      let changes = Array.isArray(item.changes)
        ? item.changes
        : Array.isArray(item.changeDetails)
        ? item.changeDetails
        : [];

      if (!changes.length && remark) {
        changes = parseChangesFromRemark(remark);
      }

      return {
        id: item.id ?? `i-${idx}`,
        date,
        remark,
        achieved: achieved != null ? Number(achieved) : null,
        target: target != null ? Number(target) : null,
        prevAchieved:
          prevAchieved != null && Number.isFinite(Number(prevAchieved))
            ? Number(prevAchieved)
            : null,
        prevTarget:
          prevTarget != null && Number.isFinite(Number(prevTarget))
            ? Number(prevTarget)
            : null,
        unit: item.unit || '',
        user,
        status: item.status || '',
        changes,
      };
    })
    .filter(
      (x) =>
        x.remark ||
        x.achieved != null ||
        x.status ||
        (x.changes && x.changes.length > 0)
    );
}

function mergeHistory(apiList, localList) {
  const seen = new Set();
  const out = [];
  const keyOf = (e) => `${e.date || ''}|${e.remark || ''}|${e.achieved ?? ''}`;

  [...localList, ...apiList].forEach((e) => {
    const k = keyOf(e);
    if (seen.has(k)) return;
    seen.add(k);
    out.push(e);
  });

  out.sort((a, b) => {
    const ta = new Date(a.date || 0).getTime() || 0;
    const tb = new Date(b.date || 0).getTime() || 0;
    return tb - ta;
  });

  return out;
}

function loadLocal(projectId) {
  try {
    const raw = localStorage.getItem(LOCAL_KEY(projectId));
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function getStatusClass(status) {
  const s = String(status || '').toLowerCase();
  if (s.includes('complete')) return 'ph-status--completed';
  if (s.includes('ongoing')) return 'ph-status--ongoing';
  if (s.includes('hold')) return 'ph-status--hold';
  if (s.includes('delay')) return 'ph-status--delayed';
  if (s.includes('plan')) return 'ph-status--planned';
  return 'ph-status--default';
}

const ProgressHistory = ({ projectId, project }) => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(true);

  const fetchHistory = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    setError('');

    let apiList = [];
    let apiOk = false;

    const endpoints = [
      `/projects/${projectId}/history`,
      `/projects/${projectId}/progress-history`,
      `/projects/${projectId}/remarks`,
    ];

    for (const ep of endpoints) {
      try {
        const data = await apiRequest(ep);
        apiList = normalizeList(data);
        apiOk = true;
        break;
      } catch {
        // try next
      }
    }

    if (!apiOk) {
      apiList = normalizeList(
        project?.progress_history || project?.history || project?.remarks
      );
    }

    const localList = loadLocal(projectId);
    const merged = mergeHistory(apiList, localList);

    // If history is completely empty but project has achieved/target, show current snapshot
    if (merged.length === 0 && project) {
      const curAch = Number(project.achieved_value);
      const curTgt = Number(project.target_value);
      if (Number.isFinite(curAch) && Number.isFinite(curTgt) && curTgt > 0) {
        merged.push({
          id: `current-${projectId}`,
          date: project.updated_at || project.start_date || new Date().toISOString(),
          remark: 'Current project progress snapshot',
          achieved: curAch,
          target: curTgt,
          prevAchieved: null,
          prevTarget: null,
          unit: project.unit || '',
          user: '',
          status: project.status || '',
          changes: [],
        });
      }
    }

    setHistory(merged);
    setLoading(false);
  }, [projectId, project]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  useEffect(() => {
    if (!project) return;
    fetchHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    project?.achieved_value,
    project?.target_value,
    project?.status,
    project?.remarks,
    project?.description,
    project?.updated_at,
  ]);

  return (
    <div className="ph-wrap">
      <div className="ph-head">
        <div className="ph-head__left">
          <span className="ph-head__icon">
            <HistoryIcon size={18} />
          </span>
          <div className="ph-head__text">
            <h4 className="ph-title">Progress History</h4>
            <p className="ph-sub">
              Target achieved, progress % &amp; exact edits logged for this project
            </p>
          </div>
          <span className="ph-count">{history.length}</span>
        </div>

        <div className="ph-head__actions">
          <button
            type="button"
            className="ph-icon-btn"
            onClick={fetchHistory}
            title="Refresh history"
          >
            <RefreshCw size={15} className={loading ? 'ph-spin' : ''} />
          </button>
          <button
            type="button"
            className="ph-icon-btn"
            onClick={() => setExpanded((v) => !v)}
            title={expanded ? 'Collapse' : 'Expand'}
          >
            {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="ph-body">
          {loading && history.length === 0 && (
            <div className="ph-state">
              <span className="ph-spinner" /> Loading history...
            </div>
          )}

          {!loading && history.length === 0 && (
            <div className="ph-state ph-state--empty">
              <Sparkles size={18} />
              <span>
                No history yet. Edit this project to start logging changes.
              </span>
            </div>
          )}

          {history.length > 0 && (
            <ul className="ph-timeline">
              {history.map((item, idx) => {
                const isLatest = idx === 0;

                const hasAchieved =
                  item.achieved != null && Number.isFinite(item.achieved);
                const hasTarget =
                  item.target != null && Number.isFinite(item.target) && item.target > 0;

                const pct =
                  hasAchieved && hasTarget
                    ? calcPct(item.achieved, item.target)
                    : null;

                const prevPct =
                  item.prevAchieved != null && hasTarget
                    ? calcPct(item.prevAchieved, item.target)
                    : null;

                const deltaAchieved =
                  hasAchieved && item.prevAchieved != null
                    ? Math.round((item.achieved - item.prevAchieved) * 10) / 10
                    : null;

                const deltaTarget =
                  hasTarget && item.prevTarget != null
                    ? Math.round((item.target - item.prevTarget) * 10) / 10
                    : null;

                const remaining =
                  hasAchieved && hasTarget
                    ? Math.max(0, Math.round((item.target - item.achieved) * 10) / 10)
                    : null;

                const structuredChanges = Array.isArray(item.changes)
                  ? item.changes
                  : [];

                // Check if remark is only an auto-generated "Updated: ..." string already shown in changes
                const isAutoUpdatedRemark =
                  typeof item.remark === 'string' &&
                  /^updated:/i.test(item.remark.trim()) &&
                  structuredChanges.length > 0;

                const displayRemark =
                  item.remark && !isAutoUpdatedRemark ? item.remark : '';

                return (
                  <li
                    key={`${item.id}-${idx}`}
                    className={`ph-item ${isLatest ? 'ph-item--latest' : ''}`}
                  >
                    <div className="ph-item__rail">
                      <span className="ph-item__dot">
                        {isLatest && <CheckCircle2 size={10} />}
                      </span>
                    </div>

                    <div className="ph-item__card">
                      {/* Top Row */}
                      <div className="ph-item__top">
                        <div className="ph-item__badges">
                          <span className="ph-date-pill">
                            <Calendar size={12} />
                            {formatWhen(item.date)}
                          </span>
                          {isLatest && (
                            <span className="ph-latest-pill">LATEST</span>
                          )}
                        </div>

                        {item.status && (
                          <span
                            className={`ph-status-pill ${getStatusClass(
                              item.status
                            )}`}
                          >
                            {String(item.status).replace('_', ' ')}
                          </span>
                        )}
                      </div>

                      {/* User's custom remark text */}
                      {displayRemark && (
                        <p className="ph-item__remark">{displayRemark}</p>
                      )}

                      {/* PROGRESS SNAPSHOT: Achieved / Target / % / Delta */}
                      {(hasAchieved || hasTarget) && (
                        <div className="ph-snapshot">
                          <div className="ph-snapshot__head">
                            <span className="ph-snapshot__label">
                              <TrendingUp size={14} />
                              Progress Snapshot
                            </span>

                            <div className="ph-snapshot__pct-wrap">
                              {pct != null && (
                                <span className="ph-pct-badge">
                                  {formatPct(pct)}
                                </span>
                              )}
                              {deltaAchieved != null &&
                                deltaAchieved !== 0 && (
                                  <span
                                    className={`ph-delta-badge ${
                                      deltaAchieved > 0
                                        ? 'ph-delta-badge--up'
                                        : 'ph-delta-badge--down'
                                    }`}
                                  >
                                    {deltaAchieved > 0 ? '+' : ''}
                                    {formatNum(deltaAchieved)}{' '}
                                    {item.unit}
                                  </span>
                                )}
                            </div>
                          </div>

                          {pct != null && (
                            <div className="ph-snapshot__bar">
                              <div
                                className="ph-snapshot__bar-fill"
                                style={{
                                  width: `${Math.min(100, Math.max(0, pct))}%`,
                                }}
                              />
                            </div>
                          )}

                          <div className="ph-snapshot__grid">
                            <div className="ph-stat-box ph-stat-box--achieved">
                              <small>Achieved</small>
                              <strong>
                                {formatNum(item.achieved)}{' '}
                                {item.unit}
                              </strong>
                              {item.prevAchieved != null &&
                                item.prevAchieved !== item.achieved && (
                                  <span className="ph-stat-diff">
                                    {formatNum(item.prevAchieved)} →{' '}
                                    {formatNum(item.achieved)}
                                    {deltaAchieved != null && (
                                      <>
                                        {' '}
                                        (
                                        {deltaAchieved > 0 ? '+' : ''}
                                        {formatNum(deltaAchieved)})
                                      </>
                                    )}
                                  </span>
                                )}
                            </div>

                            <div className="ph-stat-box ph-stat-box--target">
                              <small>Target Goal</small>
                              <strong>
                                {hasTarget
                                  ? `${formatNum(item.target)} ${item.unit}`
                                  : '—'}
                              </strong>
                              {deltaTarget != null &&
                                deltaTarget !== 0 && (
                                  <span className="ph-stat-diff">
                                    {formatNum(item.prevTarget)} →{' '}
                                    {formatNum(item.target)} (
                                    {deltaTarget > 0 ? '+' : ''}
                                    {formatNum(deltaTarget)})
                                  </span>
                                )}
                            </div>

                            {remaining != null && (
                              <div className="ph-stat-box ph-stat-box--remaining">
                                <small>Remaining</small>
                                <strong>
                                  {formatNum(remaining)} {item.unit}
                                </strong>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* WHAT CHANGED: Structured list of edited fields */}
                      {structuredChanges.length > 0 && (
                        <div className="ph-changes">
                          <div className="ph-changes__title">
                            <Pencil size={13} />
                            <span>What Changed</span>
                          </div>
                          <div className="ph-changes__list">
                            {structuredChanges.map((ch, cIdx) => {
                              const field = ch.field || 'Field';
                              const from = ch.from ?? '—';
                              const to = ch.to ?? '—';
                              const isAchieved =
                                String(field).toLowerCase().includes('achieved');
                              const isTarget =
                                String(field).toLowerCase().includes('target');

                              return (
                                <div
                                  key={`${field}-${cIdx}`}
                                  className={`ph-change-row ${
                                    isAchieved || isTarget
                                      ? 'ph-change-row--metric'
                                      : ''
                                  }`}
                                >
                                  <span className="ph-change-field">
                                    {field}
                                  </span>
                                  <span className="ph-change-values">
                                    <em className="ph-change-old">{from}</em>
                                    <ArrowRight size={12} />
                                    <b className="ph-change-new">{to}</b>
                                    {ch.delta != null && ch.delta !== 0 && (
                                      <span className="ph-change-delta">
                                        {ch.delta > 0 ? '+' : ''}
                                        {formatNum(ch.delta)}
                                      </span>
                                    )}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Fallback if no structured changes and no snapshot */}
                      {!hasAchieved &&
                        !hasTarget &&
                        structuredChanges.length === 0 &&
                        !displayRemark && (
                          <p className="ph-item__remark ph-muted">
                            Project update recorded
                          </p>
                        )}

                      {/* Footer meta */}
                      <div className="ph-item__meta">
                        {item.user && (
                          <span className="ph-chip ph-chip--user">
                            <User size={13} />
                            <span>{item.user}</span>
                          </span>
                        )}
                        {pct != null && (
                          <span className="ph-chip ph-chip--achieved">
                            <Target size={13} />
                            <span>
                              {formatNum(item.achieved)} /{' '}
                              {formatNum(item.target)} {item.unit} ({formatPct(pct)})
                            </span>
                          </span>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {error && (
            <div className="ph-state ph-state--error">
              <AlertCircle size={15} /> {error}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ProgressHistory;