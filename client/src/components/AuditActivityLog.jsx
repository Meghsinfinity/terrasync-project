import { useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  UserPlus,
  TrendingUp,
  RefreshCw,
  FileClock,
  Clock,
  Search,
} from 'lucide-react';
import * as apiModule from '../services/api';
import './AuditActivityLog.css';

const apiRequest =
  apiModule.apiRequest || apiModule.apiFetch || apiModule.default;

const USER_DIR_KEY = 'terrasync:user-directory';

const ACTION_META = {
  created: { label: 'Created', icon: UserPlus, tone: 'created' },
  progress: { label: 'Progress Updated', icon: TrendingUp, tone: 'progress' },
  status: { label: 'Status Changed', icon: RefreshCw, tone: 'status' },
  updated: { label: 'Project Updated', icon: FileClock, tone: 'updated' },
};

const STATUS_META = {
  ongoing: { label: 'Ongoing', tone: 'ongoing' },
  active: { label: 'Ongoing', tone: 'ongoing' },
  completed: { label: 'Completed', tone: 'completed' },
  complete: { label: 'Completed', tone: 'completed' },
  planned: { label: 'Planned', tone: 'planned' },
  delayed: { label: 'Delayed', tone: 'delayed' },
  onhold: { label: 'On Hold', tone: 'onhold' },
  'on hold': { label: 'On Hold', tone: 'onhold' },
  on_hold: { label: 'On Hold', tone: 'onhold' },
};

function normalizeStatus(value) {
  if (!value) return 'Ongoing';
  const key = String(value).trim().toLowerCase().replace(/[_-]+/g, ' ');
  const compact = key.replace(/\s+/g, '');
  return (
    STATUS_META[key]?.label ||
    STATUS_META[compact]?.label ||
    String(value).replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

function parseNumeric(val) {
  if (val == null) return NaN;
  if (typeof val === 'number') return Number.isFinite(val) ? val : NaN;
  const str = String(val).replace(/,/g, '').replace(/%/g, '').trim();
  const m = str.match(/-?\d+(\.\d+)?/);
  return m ? parseFloat(m[0]) : NaN;
}

function formatNum(n) {
  if (!Number.isFinite(n)) return '';
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10);
}

function formatPct(n) {
  if (!Number.isFinite(n)) return '';
  return Number.isInteger(n)
    ? `${n}%`
    : `${(Math.round(n * 10) / 10).toFixed(1)}%`;
}

function parseRatioString(str) {
  if (typeof str !== 'string') return null;
  const m = str.match(
    /(\d[\d,.]*)\s*(?:[a-zA-Z]+)?\s*\/\s*(\d[\d,.]*)\s*(?:([a-zA-Z]+))?/
  );
  if (!m) return null;
  const cur = parseNumeric(m[1]);
  const tgt = parseNumeric(m[2]);
  const unit = m[3] || '';
  if (!Number.isFinite(cur) || !Number.isFinite(tgt) || tgt <= 0) return null;
  return {
    current: cur,
    target: tgt,
    unit,
    pct: Math.round((cur / tgt) * 1000) / 10,
    formatted: `${formatNum(cur)} / ${formatNum(tgt)}${unit ? ` ${unit}` : ''}`,
  };
}

const PERCENT_KEYS = [
  'progress',
  'progress_percent',
  'progressPercent',
  'progress_percentage',
  'progressPercentage',
  'progress_pct',
  'completion',
  'completion_percent',
  'completionPercent',
  'completion_percentage',
  'completionPercentage',
  'completion_pct',
  'percent_complete',
  'percentComplete',
  'percentage',
];

const CURRENT_KEYS = [
  'current',
  'current_value',
  'currentValue',
  'current_amount',
  'currentAmount',
  'current_metric',
  'currentMetric',
  'current_count',
  'currentCount',
  'achieved',
  'achieved_value',
  'achievedValue',
  'actual',
  'completed_value',
  'completedValue',
  'metric_value',
  'metricValue',
  'value',
];

const TARGET_KEYS = [
  'target',
  'target_value',
  'targetValue',
  'target_amount',
  'targetAmount',
  'target_metric',
  'targetMetric',
  'target_count',
  'targetCount',
  'goal',
  'goal_value',
  'goalValue',
  'total_value',
  'totalValue',
  'planned',
  'required',
];

const UNIT_KEYS = [
  'unit',
  'metric_unit',
  'metricUnit',
  'measurement_unit',
  'measurementUnit',
  'uom',
];

function extractMetricInfo(p) {
  if (!p || typeof p !== 'object') return null;

  for (const val of Object.values(p)) {
    if (typeof val === 'string') {
      const ratio = parseRatioString(val);
      if (ratio && ratio.target > 0) return ratio;
    }
  }

  for (const val of Object.values(p)) {
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      const nested = extractMetricInfo(val);
      if (nested) return nested;
    }
    if (Array.isArray(val)) {
      for (const item of val.slice(0, 3)) {
        if (item && typeof item === 'object') {
          const nested = extractMetricInfo(item);
          if (nested) return nested;
        }
      }
    }
  }

  let cur = NaN;
  let tgt = NaN;
  for (const k of CURRENT_KEYS) {
    if (p[k] != null) {
      const n = parseNumeric(p[k]);
      if (Number.isFinite(n)) {
        cur = n;
        break;
      }
    }
  }
  for (const k of TARGET_KEYS) {
    if (p[k] != null) {
      const n = parseNumeric(p[k]);
      if (Number.isFinite(n) && n > 0) {
        tgt = n;
        break;
      }
    }
  }

  if (Number.isFinite(cur) && Number.isFinite(tgt) && tgt > 0) {
    let unit = '';
    for (const uk of UNIT_KEYS) {
      if (p[uk]) {
        unit = String(p[uk]).trim();
        break;
      }
    }
    return {
      current: cur,
      target: tgt,
      unit,
      pct: Math.round((cur / tgt) * 1000) / 10,
      formatted: `${formatNum(cur)} / ${formatNum(tgt)}${unit ? ` ${unit}` : ''}`,
    };
  }

  return null;
}

function getProjectProgress(p) {
  if (!p) return 0;
  const metric = extractMetricInfo(p);
  if (metric && metric.pct > 0) return metric.pct;

  for (const k of PERCENT_KEYS) {
    if (p[k] != null) {
      const n = parseNumeric(p[k]);
      if (Number.isFinite(n) && n > 0) return Math.min(100, n);
    }
  }
  if (normalizeStatus(p.status) === 'Completed') return 100;
  return 0;
}

function formatTimestamp(value) {
  if (!value) return 'Unknown time';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function timeAgo(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return 'just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function getLoggedInUser() {
  try {
    const raw = localStorage.getItem('user');
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function extractName(val) {
  if (!val) return '';
  if (typeof val === 'string') {
    return val.trim().replace(/^portfolio\s+/i, '');
  }
  if (typeof val === 'object') {
    const first = val.first_name || val.firstName || '';
    const last = val.last_name || val.lastName || '';
    const combined = `${first} ${last}`.trim();
    return (
      val.name ||
      val.full_name ||
      val.fullName ||
      val.display_name ||
      val.displayName ||
      val.username ||
      val.user_name ||
      val.manager_name ||
      val.managerName ||
      combined ||
      val.email ||
      ''
    );
  }
  return '';
}

function getLoggedInUserName() {
  const u = getLoggedInUser();
  if (!u) return '';
  return extractName(u);
}

function getLoggedInUserId() {
  const u = getLoggedInUser();
  if (!u) return null;
  return u.id ?? u.userId ?? u.user_id ?? null;
}

function readUserDirectory() {
  const dir = {};

  // 1. Persisted directory map: { "4": "Meghana" }
  try {
    const raw = localStorage.getItem(USER_DIR_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        Object.entries(parsed).forEach(([id, name]) => {
          if (id && name && typeof name === 'string') {
            dir[String(id)] = name.trim();
          }
        });
      }
    }
  } catch {
    /* ignore */
  }

  // 2. Logged-in user
  const currentId = getLoggedInUserId();
  const currentName = getLoggedInUserName();
  if (currentId != null && currentName) {
    dir[String(currentId)] = currentName;
  }

  // 3. Scan local project history entries
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith('terrasync:project-history:')) continue;
      const arr = JSON.parse(localStorage.getItem(key) || '[]');
      if (!Array.isArray(arr)) continue;
      arr.forEach((entry) => {
        if (!entry || typeof entry !== 'object') return;
        const uid = entry.userId ?? entry.actorId ?? entry.user_id ?? entry.performed_by;
        const uname = entry.userName ?? entry.actorName ?? entry.performed_by_name ?? entry.actor ?? entry.user;
        if (
          uid != null &&
          uname &&
          typeof uname === 'string' &&
          uname.trim() &&
          uname.trim().toLowerCase() !== 'you'
        ) {
          dir[String(uid)] = uname.trim();
        }
      });
    }
  } catch {
    /* ignore */
  }

  return dir;
}

function writeUserDirectory(dir) {
  try {
    const existing = readUserDirectory();
    const merged = { ...existing, ...dir };
    localStorage.setItem(USER_DIR_KEY, JSON.stringify(merged));
  } catch {
    /* ignore */
  }
}

/* Numeric ID -> Name via directory/logged-in user, fallback "#4" */
function normalizeActorValue(raw, directory = {}) {
  if (raw == null || raw === '') return '';

  // Pure number or numeric string -> resolve via directory / logged-in user
  if (typeof raw === 'number' || /^\d+$/.test(String(raw).trim())) {
    const id = String(raw).trim();
    const currentId = getLoggedInUserId();
    if (currentId != null && String(currentId) === id) {
      const myName = getLoggedInUserName();
      if (myName) return myName;
    }
    if (directory && directory[id]) {
      return directory[id];
    }
    return `#${id}`;
  }

  // Object with id + name
  if (typeof raw === 'object') {
    const nm = extractName(raw);
    if (nm) return normalizeActorValue(nm, directory);
    const objId = raw.id ?? raw.user_id ?? raw.userId;
    if (objId != null) return normalizeActorValue(objId, directory);
    return '';
  }

  const name = extractName(raw);
  if (!name) return '';
  if (/^\d+$/.test(name)) return normalizeActorValue(name, directory);

  const lower = name.toLowerCase().trim();

  // Handle "Manager #4" / "Manager 4"
  const mgrMatch = lower.match(/^(?:manager|user)\s*#?(\d+)$/);
  if (mgrMatch) {
    const id = mgrMatch[1];
    if (directory && directory[id]) return directory[id];
    const currentId = getLoggedInUserId();
    if (currentId != null && String(currentId) === id) {
      const myName = getLoggedInUserName();
      if (myName) return myName;
    }
    return `#${id}`;
  }

  if (lower === 'admin' || lower === 'administrator' || lower === 'super_admin') {
    const currentId = getLoggedInUserId();
    if (currentId != null && directory[String(currentId)]) {
      return directory[String(currentId)];
    }
    const myName = getLoggedInUserName();
    return myName || 'Admin';
  }

  if (
    lower === 'project_manager' ||
    lower === 'project manager' ||
    lower === 'manager'
  ) {
    const currentId = getLoggedInUserId();
    if (currentId != null && directory[String(currentId)]) {
      return directory[String(currentId)];
    }
    const myName = getLoggedInUserName();
    return myName || 'Project Manager';
  }

  if (lower === 'viewer') {
    const currentId = getLoggedInUserId();
    if (currentId != null && directory[String(currentId)]) {
      return directory[String(currentId)];
    }
    const myName = getLoggedInUserName();
    return myName || 'Viewer';
  }

  if (lower === 'system' || lower === 'auto') {
    return 'System';
  }

  return name;
}

function resolveActor(entry, directory = {}) {
  if (!entry || typeof entry !== 'object') return '';

  // 1. Explicit name fields first
  const nameKeys = [
    'actor_name',
    'actorName',
    'performed_by_name',
    'performedByName',
    'user_name',
    'userName',
    'username',
    'changed_by_name',
    'changedByName',
    'updated_by_name',
    'updatedByName',
    'created_by_name',
    'createdByName',
    'assigned_to_name',
    'assignedToName',
    'owner_name',
    'ownerName',
    'manager_name',
    'managerName',
    'performed_by_user_name',
    'actor_full_name',
  ];

  for (const k of nameKeys) {
    if (entry[k] != null && entry[k] !== '') {
      const val = normalizeActorValue(entry[k], directory);
      if (val) return val;
    }
  }

  // 2. Object / ID fields
  const actorKeys = [
    'actor',
    'performed_by',
    'performedBy',
    'performed_by_id',
    'performedById',
    'user',
    'user_info',
    'userInfo',
    'changed_by',
    'changedBy',
    'changed_by_id',
    'updated_by',
    'updatedBy',
    'updated_by_id',
    'updatedById',
    'created_by',
    'createdBy',
    'created_by_id',
    'createdById',
    'assigned_to',
    'assignedTo',
    'assigned_to_id',
    'owner',
    'manager',
    'actor_id',
    'actorId',
    'user_id',
    'userId',
  ];

  for (const k of actorKeys) {
    if (entry[k] != null && entry[k] !== '') {
      const val = normalizeActorValue(entry[k], directory);
      if (val) return val;
    }
  }

  // 3. Nested containers
  for (const nestedKey of [
    'metadata',
    'meta',
    'payload',
    'data',
    'user_info',
    'actor_info',
    'performed_by_user',
    'updated_by_user',
    'created_by_user',
  ]) {
    if (entry[nestedKey] && typeof entry[nestedKey] === 'object') {
      const nested = resolveActor(entry[nestedKey], directory);
      if (nested) return nested;
    }
  }

  return '';
}

function parseTime(val) {
  if (!val) return null;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
}

function collectDirectoryFromProps(projects, auditLogs) {
  const dir = {};

  const addPair = (id, name) => {
    if (id != null && name && typeof name === 'string' && name.trim()) {
      dir[String(id)] = name.trim();
    }
  };

  (Array.isArray(projects) ? projects : []).forEach((p) => {
    if (!p || typeof p !== 'object') return;
    addPair(p.assigned_to ?? p.assignedTo, p.assigned_to_name ?? p.manager_name ?? p.managerName ?? extractName(p.assigned_to_user ?? p.manager));
    addPair(p.updated_by ?? p.updatedBy, p.updated_by_name ?? p.updatedByName ?? extractName(p.updated_by_user ?? p.updatedByUser));
    addPair(p.created_by ?? p.createdBy, p.created_by_name ?? p.createdByName ?? extractName(p.created_by_user ?? p.createdByUser));
    addPair(p.user_id ?? p.userId, p.user_name ?? p.userName ?? extractName(p.user));
  });

  (Array.isArray(auditLogs) ? auditLogs : []).forEach((l) => {
    if (!l || typeof l !== 'object') return;
    addPair(l.performed_by ?? l.performedBy ?? l.actor_id ?? l.actorId ?? l.user_id ?? l.userId,
      l.performed_by_name ?? l.performedByName ?? l.actor_name ?? l.actorName ?? l.user_name ?? l.userName ?? extractName(l.actor ?? l.performed_by ?? l.user));
    addPair(l.updated_by ?? l.updatedBy, l.updated_by_name ?? l.updatedByName);
    addPair(l.created_by ?? l.createdBy, l.created_by_name ?? l.createdByName);
    if (l.metadata && typeof l.metadata === 'object') {
      const m = l.metadata;
      addPair(m.performed_by ?? m.actor_id ?? m.user_id ?? m.updated_by, m.performed_by_name ?? m.actor_name ?? m.user_name ?? m.updated_by_name ?? extractName(m.actor ?? m.user));
    }
  });

  return dir;
}

function buildAuditEvents({ auditLogs, projects, directory = {} }) {
  const sourceProjects = Array.isArray(projects) ? projects : [];

  const projectById = new Map();
  const projectByName = new Map();
  sourceProjects.forEach((p) => {
    if (!p) return;
    if (p.id != null) projectById.set(String(p.id), p);
    const nm = String(p.name || p.title || p.project_name || '')
      .trim()
      .toLowerCase();
    if (nm) projectByName.set(nm, p);
  });

  const findProjectForLog = (log) => {
    if (!log) return null;
    if (log.project_id != null && projectById.has(String(log.project_id))) {
      return projectById.get(String(log.project_id));
    }
    const nm = String(
      log.project_name || log.projectName || log.project?.name || ''
    )
      .trim()
      .toLowerCase();
    if (nm && projectByName.has(nm)) return projectByName.get(nm);
    return null;
  };

  const rawLogs = Array.isArray(auditLogs) ? auditLogs : [];
  if (rawLogs.length > 0) {
    return rawLogs
      .map((log, index) => {
        const rawAction = String(
          log.action || log.event || log.type || 'updated'
        ).toLowerCase();

        let actionKey = 'updated';
        if (rawAction.includes('create') || rawAction.includes('add')) {
          actionKey = 'created';
        } else if (rawAction.includes('progress')) {
          actionKey = 'progress';
        } else if (rawAction.includes('status')) {
          actionKey = 'status';
        }

        const meta = ACTION_META[actionKey];
        const matchedProject = findProjectForLog(log);

        const projectName =
          log.project_name ||
          log.projectName ||
          log.project?.name ||
          log.project_title ||
          matchedProject?.name ||
          'Unnamed Project';

        const category =
          log.category ||
          log.project?.category ||
          matchedProject?.category ||
          'General';

        const oldValue =
          log.old_value ?? log.previous_value ?? log.oldValue ?? null;
        const newValue =
          log.new_value ?? log.current_value ?? log.newValue ?? null;

        const detail =
          log.details ||
          log.description ||
          log.message ||
          (actionKey === 'progress'
            ? 'Progress recorded'
            : actionKey === 'status'
            ? 'Status transition'
            : 'Created');

        const rawActor = resolveActor(log, directory);
        const matchedActor = resolveActor(matchedProject, directory);

        let actor = rawActor;
        if (!actor || /^#\d+$/.test(actor)) {
          if (matchedActor && !/^#\d+$/.test(matchedActor)) {
            actor = matchedActor;
          }
        }

        return {
          id: log.id || `log-${index}`,
          actionKey,
          actionLabel: meta.label,
          icon: meta.icon,
          tone: meta.tone,
          actor,
          projectName,
          category,
          detail,
          metricText: log.metric || log.metric_text || '',
          oldValue:
            actionKey === 'status' && oldValue
              ? normalizeStatus(oldValue)
              : oldValue,
          newValue:
            actionKey === 'status' && newValue
              ? normalizeStatus(newValue)
              : newValue,
          timestamp:
            log.timestamp || log.created_at || log.createdAt || log.time,
        };
      })
      .sort(
        (a, b) =>
          (parseTime(b.timestamp) || 0) - (parseTime(a.timestamp) || 0)
      );
  }

  const events = [];

  sourceProjects.forEach((p, idx) => {
    const projectName =
      p.name || p.title || p.project_name || `Project #${idx + 1}`;
    const category = p.category || p.project_category || 'General';
    const metric = extractMetricInfo(p);
    const progress = getProjectProgress(p);
    const status = normalizeStatus(p.status || 'Ongoing');

    const createdBy =
      resolveActor(
        {
          created_by: p.created_by,
          createdBy: p.createdBy,
          created_by_name: p.created_by_name,
          created_by_user: p.created_by_user,
          owner: p.owner,
          owner_name: p.owner_name,
          manager: p.manager,
          manager_name: p.manager_name,
          user: p.user,
        },
        directory
      ) || '';

    const updatedBy =
      resolveActor(
        {
          updated_by: p.updated_by,
          updatedBy: p.updatedBy,
          updated_by_name: p.updated_by_name,
          updated_by_user: p.updated_by_user,
          last_updated_by: p.last_updated_by,
          assigned_to: p.assigned_to,
          assigned_to_name: p.assigned_to_name,
          user: p.user,
        },
        directory
      ) || createdBy;

    const createdAtRaw =
      p.created_at || p.createdAt || p.start_date || p.startDate || p.date;
    const updatedAtRaw =
      p.updated_at ||
      p.updatedAt ||
      p.last_updated_at ||
      p.lastUpdated ||
      null;

    events.push({
      id: `created-${p.id ?? idx}`,
      actionKey: 'created',
      actionLabel: 'Created',
      icon: ACTION_META.created.icon,
      tone: 'created',
      actor: createdBy,
      projectName,
      category,
      detail: 'Created',
      metricText: '',
      oldValue: null,
      newValue: null,
      timestamp: createdAtRaw || updatedAtRaw || new Date().toISOString(),
      sortWeight: 1,
    });

    const explicitPrev =
      p.previous_progress != null
        ? parseNumeric(p.previous_progress)
        : p.old_progress != null
        ? parseNumeric(p.old_progress)
        : null;

    if (progress > 0) {
      const hasRealPrev =
        Number.isFinite(explicitPrev) && explicitPrev !== progress;

      if (hasRealPrev) {
        const delta = Math.round((progress - explicitPrev) * 10) / 10;
        events.push({
          id: `progress-${p.id ?? idx}`,
          actionKey: 'progress',
          actionLabel: 'Progress Updated',
          icon: ACTION_META.progress.icon,
          tone: 'progress',
          actor: updatedBy,
          projectName,
          category,
          detail: 'Progress updated',
          metricText: metric?.formatted || '',
          oldValue: formatPct(explicitPrev),
          newValue: formatPct(progress),
          deltaText: `${delta > 0 ? '+' : ''}${formatPct(delta)}`,
          timestamp: updatedAtRaw || createdAtRaw || new Date().toISOString(),
          sortWeight: 2,
        });
      } else {
        events.push({
          id: `progress-${p.id ?? idx}`,
          actionKey: 'progress',
          actionLabel: 'Progress Updated',
          icon: ACTION_META.progress.icon,
          tone: 'progress',
          actor: updatedBy,
          projectName,
          category,
          detail: 'Progress recorded',
          metricText: metric?.formatted || '',
          oldValue: null,
          newValue: formatPct(progress),
          timestamp: updatedAtRaw || createdAtRaw || new Date().toISOString(),
          sortWeight: 2,
        });
      }
    }

    const explicitPrevStatus =
      p.previous_status || p.previousStatus || null;

    let prevStatus = explicitPrevStatus
      ? normalizeStatus(explicitPrevStatus)
      : null;

    if (!prevStatus) {
      if (status === 'Completed' || progress >= 100) {
        prevStatus = 'Ongoing';
      } else if (status === 'Delayed' || status === 'On Hold') {
        prevStatus = 'Ongoing';
      } else if (status === 'Ongoing' && progress > 0) {
        prevStatus = 'Planned';
      }
    }

    if (prevStatus && prevStatus !== status) {
      events.push({
        id: `status-${p.id ?? idx}`,
        actionKey: 'status',
        actionLabel: 'Status Changed',
        icon: ACTION_META.status.icon,
        tone: 'status',
        actor: updatedBy,
        projectName,
        category,
        detail: 'Status transition',
        metricText: '',
        oldValue: prevStatus,
        newValue: status,
        timestamp: updatedAtRaw || createdAtRaw || new Date().toISOString(),
        sortWeight: 3,
      });
    }
  });

  return events
    .sort((a, b) => {
      const diff =
        (parseTime(b.timestamp) || 0) - (parseTime(a.timestamp) || 0);
      if (diff !== 0) return diff;
      return (a.sortWeight || 0) - (b.sortWeight || 0);
    })
    .slice(0, 24);
}

export default function AuditActivityLog({ auditLogs = [], projects = [] }) {
  const [activityFilter, setActivityFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [directoryTick, setDirectoryTick] = useState(0);

  // Fetch users list to map numeric IDs (e.g. 4 -> Meghana)
  useEffect(() => {
    let cancelled = false;

    const fetchUsers = async () => {
      if (!apiRequest) return;

      const currentDir = {
        ...readUserDirectory(),
        ...collectDirectoryFromProps(projects, auditLogs),
      };

      const collectIds = (val, set) => {
        if (val == null || val === '') return;
        if (typeof val === 'number' || /^\d+$/.test(String(val).trim())) {
          set.add(String(val).trim());
        } else if (typeof val === 'object') {
          const id = val.id ?? val.user_id ?? val.userId;
          if (id != null) set.add(String(id).trim());
        }
      };

      const ids = new Set();
      (Array.isArray(auditLogs) ? auditLogs : []).forEach((l) => {
        collectIds(l.performed_by, ids);
        collectIds(l.performed_by_id, ids);
        collectIds(l.actor_id, ids);
        collectIds(l.user_id, ids);
        collectIds(l.updated_by, ids);
        collectIds(l.created_by, ids);
      });
      (Array.isArray(projects) ? projects : []).forEach((p) => {
        collectIds(p.assigned_to, ids);
        collectIds(p.updated_by, ids);
        collectIds(p.created_by, ids);
      });

      const unknownIds = Array.from(ids).filter((id) => !currentDir[id]);
      let updated = false;

      const mergeList = (list) => {
        if (!Array.isArray(list)) return;
        list.forEach((u) => {
          const id = u?.id ?? u?.user_id ?? u?.userId;
          const name = extractName(u);
          if (id != null && name) {
            currentDir[String(id)] = name;
            updated = true;
          }
        });
      };

      // Try general users endpoints first
      for (const ep of ['/users', '/auth/users', '/users/list']) {
        try {
          const data = await apiRequest(ep);
          const list = Array.isArray(data)
            ? data
            : data?.users || data?.data || data?.items || [];
          if (list.length > 0) {
            mergeList(list);
            break;
          }
        } catch {
          /* ignore unavailable/forbidden endpoint */
        }
      }

      // Fallback: fetch individual unknown IDs (e.g. /users/4)
      for (const id of unknownIds) {
        if (currentDir[id]) continue;
        for (const ep of [`/users/${id}`, `/auth/users/${id}`]) {
          try {
            const data = await apiRequest(ep);
            const userObj = data?.user || data?.data || data;
            mergeList([userObj]);
            break;
          } catch {
            /* ignore */
          }
        }
      }

      if (!cancelled && updated) {
        writeUserDirectory(currentDir);
        setDirectoryTick((t) => t + 1);
      }
    };

    fetchUsers();

    return () => {
      cancelled = true;
    };
  }, [auditLogs, projects]);

  const userDirectory = useMemo(() => {
    // eslint-disable-next-line no-unused-vars
    const _tick = directoryTick;
    return {
      ...readUserDirectory(),
      ...collectDirectoryFromProps(projects, auditLogs),
    };
  }, [auditLogs, projects, directoryTick]);

  const allEvents = useMemo(
    () => buildAuditEvents({ auditLogs, projects, directory: userDirectory }),
    [auditLogs, projects, userDirectory]
  );

  const activityCounts = useMemo(
    () => ({
      all: allEvents.length,
      created: allEvents.filter((e) => e.actionKey === 'created').length,
      progress: allEvents.filter((e) => e.actionKey === 'progress').length,
      status: allEvents.filter((e) => e.actionKey === 'status').length,
    }),
    [allEvents]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allEvents.filter((ev) => {
      if (activityFilter !== 'all' && ev.actionKey !== activityFilter) {
        return false;
      }
      if (!q) return true;
      return (
        ev.projectName.toLowerCase().includes(q) ||
        ev.actor.toLowerCase().includes(q) ||
        ev.detail.toLowerCase().includes(q) ||
        ev.category.toLowerCase().includes(q) ||
        (ev.metricText || '').toLowerCase().includes(q)
      );
    });
  }, [allEvents, activityFilter, query]);

  const activityTabs = [
    { key: 'all', label: 'All Activity', count: activityCounts.all },
    { key: 'created', label: 'Created', count: activityCounts.created },
    { key: 'progress', label: 'Progress Updated', count: activityCounts.progress },
    { key: 'status', label: 'Status Changed', count: activityCounts.status },
  ];

  const hideUpdatesColumn = activityFilter === 'created';
  const isFilteredView = activityFilter !== 'all' && !hideUpdatesColumn;

  return (
    <section className="audit-panel">
      <div className="audit-panel__head">
        <div className="audit-panel__text">
          <h2 className="audit-panel__title">
            <ShieldCheck size={22} style={{ flexShrink: 0 }} />
            <span>AUDIT TRAIL &amp; ACCOUNTABILITY</span>
          </h2>
          <p className="audit-panel__sub">
            Track project creation, progress updates, category, status, and timestamps across Admin, Manager, and Viewer roles.
          </p>
        </div>
      </div>

      <div className="audit-filter-row">
        <div className="audit-filters">
          {activityTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`audit-filter-btn ${
                activityFilter === tab.key ? 'is-active' : ''
              }`}
              onClick={() => setActivityFilter(tab.key)}
            >
              <span>{tab.label}</span>
              <span className="audit-filter-count">{tab.count}</span>
            </button>
          ))}
        </div>

        <div className="audit-search">
          <Search size={16} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search project, category, actor..."
            aria-label="Search audit logs"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="audit-empty">
          <Clock size={20} />
          <strong>No audit events found</strong>
          <p>Try changing the activity filter or search query.</p>
        </div>
      ) : (
        <div className="audit-table-wrap">
          <table
            className={`audit-table ${
              hideUpdatesColumn ? 'no-updates' : ''
            } ${isFilteredView ? 'is-filtered' : ''}`}
          >
            <thead>
              <tr>
                <th className="col-project">Project</th>
                <th className="col-category">Category</th>
                <th className="col-actor">Performed By</th>
                {!hideUpdatesColumn && (
                  <th className="col-updates">Updates</th>
                )}
                <th className="col-time">Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((ev) => {
                const Icon = ev.icon;
                const showDiff =
                  ev.oldValue != null &&
                  ev.newValue != null &&
                  ev.oldValue !== ev.newValue;

                return (
                  <tr key={ev.id}>
                    <td className="col-project audit-cell-head" data-label="Project">
                      <strong className="audit-project-name">
                        {ev.projectName}
                      </strong>
                    </td>

                    <td className="col-category" data-label="Category">
                      <span className="audit-category-pill">{ev.category}</span>
                    </td>

                    <td className="col-actor" data-label="Performed By">
                      <span className="audit-actor__name">
                        {ev.actor || '—'}
                      </span>
                    </td>

                    {!hideUpdatesColumn && (
                      <td className="col-updates" data-label="Updates">
                        <div className="audit-change__meta">
                          {activityFilter === 'all' && (
                            <span
                              className={`audit-badge audit-badge--${ev.tone}`}
                            >
                              <Icon size={13} />
                              {ev.actionLabel}
                            </span>
                          )}

                          {showDiff ? (
                            <span className="audit-diff">
                              <em>{ev.oldValue}</em> → <b>{ev.newValue}</b>
                              {ev.deltaText && (
                                <span className="audit-delta">
                                  {ev.deltaText}
                                </span>
                              )}
                            </span>
                          ) : (
                            <>
                              {ev.metricText && (
                                <span className="audit-metric-chip">
                                  {ev.metricText}
                                </span>
                              )}
                              {ev.actionKey === 'progress' && ev.newValue && (
                                <span className="audit-current-chip">
                                  {ev.newValue}
                                </span>
                              )}
                              {ev.actionKey === 'status' && ev.newValue && (
                                <span className="audit-diff">
                                  <b>{ev.newValue}</b>
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    )}

                    <td className="col-time" data-label="Timestamp">
                      <div
                        className="audit-time"
                        title={formatTimestamp(ev.timestamp)}
                      >
                        <strong>{formatTimestamp(ev.timestamp)}</strong>
                        <span>{timeAgo(ev.timestamp)}</span>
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
  );
}