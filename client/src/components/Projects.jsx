import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  MapPin,
  RefreshCw,
  Plus,
  Pencil,
  Trash2,
  X,
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  User,
  Layers,
  SlidersHorizontal,
  TrendingUp,
  FileText,
  Sun,
  Sprout,
  Recycle,
  Droplets,
  Activity,
  Leaf,
  ArrowUpDown,
  ChevronDown,
  Check,
} from 'lucide-react';
import ProgressHistory from './ProgressHistory';
import * as apiModule from '../services/api';
import './Projects.css';

const apiRequest =
  apiModule.apiRequest || apiModule.apiFetch || apiModule.default;

const emptyForm = {
  name: '',
  description: '',
  category: 'Tree Plantation',
  location: '',
  assigned_to: '',
  target_value: '',
  achieved_value: '0',
  unit: 'trees',
  start_date: '',
  end_date: '',
  budget: '',
  status: 'planned',
  remarks: '',
};

const CATEGORIES = [
  'Tree Plantation',
  'Waste Management',
  'Water Conservation',
  'Renewable Energy',
  'Pollution Control',
  'Biodiversity',
  'Other',
];

const STATUS_TABS = [
  { key: 'all', label: 'All', color: '#0f8a61' },
  { key: 'ongoing', label: 'Ongoing', color: '#0f8a61' },
  { key: 'planned', label: 'Planned', color: '#3b6fd8' },
  { key: 'completed', label: 'Completed', color: '#b47b00' },
  { key: 'on_hold', label: 'On Hold', color: '#c2552b' },
  { key: 'delayed', label: 'Delayed', color: '#c62828' },
];

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First', hint: 'Latest created first' },
  { value: 'name', label: 'Name A–Z', hint: 'Alphabetical order' },
  { value: 'progress', label: 'Highest Progress', hint: 'Closest to target' },
  { value: 'target', label: 'Highest Target', hint: 'Largest goal size' },
];

const PROGRESS_FILTERS = [
  {
    key: 'all',
    label: 'All Progress',
    icon: <TrendingUp size={13} />,
    tone: 'forest',
  },
  {
    key: 'high',
    label: '> 75% Complete',
    mono: '> 75%',
    tone: 'emerald',
  },
  {
    key: 'mid',
    label: 'In Progress',
    mono: '(25–75%)',
    tone: 'amber',
  },
  {
    key: 'low',
    label: 'Just Started',
    mono: '< 25%',
    tone: 'sky',
  },
];

const UNIT_FILTERS = [
  {
    key: 'trees',
    label: 'Trees',
    icon: <Sprout size={13} />,
    color: '#15803d',
    bg: '#e9f8ee',
    border: '#86efac',
    activeBg: '#15803d',
  },
  {
    key: 'water',
    label: 'Liters / Water',
    icon: <Droplets size={13} />,
    color: '#0369a1',
    bg: '#e8f5fd',
    border: '#7dd3fc',
    activeBg: '#0369a1',
  },
  {
    key: 'land',
    label: 'Acres / Land',
    icon: <Layers size={13} />,
    color: '#b45309',
    bg: '#fef6e4',
    border: '#fcd34d',
    activeBg: '#b45309',
  },
];

function isProjectDelayed(project) {
  if (!project || project.status === 'completed') return false;
  if (!project.end_date) return false;

  const endDate = new Date(project.end_date);
  if (Number.isNaN(endDate.getTime())) return false;

  const today = new Date();
  endDate.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);

  return endDate < today;
}

function formatNumber(value) {
  const num = Number(value);
  if (Number.isNaN(num)) return '0';
  return num.toLocaleString('en-IN');
}

function formatPercent(value) {
  const num = Number(value);
  if (Number.isNaN(num)) return '0%';
  const rounded = Math.round(num * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)}%`;
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function getCategoryTheme(category) {
  const key = String(category || '').toLowerCase();

  if (key.includes('water')) {
    return { color: '#0e7490', bg: '#e8f6fb', border: '#7dd3fc', bar: '#0e7490' };
  }
  if (key.includes('biodiversity')) {
    return { color: '#15803d', bg: '#eaf9ef', border: '#86efac', bar: '#15803d' };
  }
  if (key.includes('tree')) {
    return { color: '#b45309', bg: '#fef7e6', border: '#fcd34d', bar: '#d97706' };
  }
  if (key.includes('renewable')) {
    return { color: '#6d28d9', bg: '#f3efff', border: '#c4b5fd', bar: '#7c3aed' };
  }
  if (key.includes('waste')) {
    return { color: '#0369a1', bg: '#ebf5ff', border: '#93c5fd', bar: '#0284c7' };
  }
  if (key.includes('pollution')) {
    return { color: '#0f766e', bg: '#e9f9f5', border: '#5eead4', bar: '#0d9488' };
  }

  return { color: '#176b45', bg: '#eef7f1', border: '#a7d7b8', bar: '#176b45' };
}

function getCategoryIcon(category) {
  const key = String(category || '').toLowerCase();
  if (key.includes('tree')) return <Sprout size={13} />;
  if (key.includes('waste')) return <Recycle size={13} />;
  if (key.includes('water')) return <Droplets size={13} />;
  if (key.includes('renewable')) return <Sun size={13} />;
  if (key.includes('pollution')) return <Activity size={13} />;
  if (key.includes('biodiversity')) return <Leaf size={13} />;
  return <Plus size={13} />;
}

function getProgressBarStyle(progress) {
  const pct = Number(progress) || 0;
  if (pct >= 100) {
    return {
      background: 'linear-gradient(90deg, #047857 0%, #10b981 52%, #bef264 100%)',
      label: '100% · Completed',
      badgeBg: '#dcfce7',
      badgeColor: '#166534',
    };
  }
  if (pct >= 75) {
    return {
      background: 'linear-gradient(90deg, #0369a1 0%, #0ea5e9 55%, #67e8f9 100%)',
      label: 'High Impact · >75%',
      badgeBg: '#e0f2fe',
      badgeColor: '#075985',
    };
  }
  if (pct >= 50) {
    return {
      background: 'linear-gradient(90deg, #b45309 0%, #f59e0b 55%, #fde047 100%)',
      label: 'Midway · 50–74%',
      badgeBg: '#fef3c7',
      badgeColor: '#92400e',
    };
  }
  if (pct >= 25) {
    return {
      background: 'linear-gradient(90deg, #c2410c 0%, #f97316 55%, #fdba74 100%)',
      label: 'Building · 25–49%',
      badgeBg: '#ffedd5',
      badgeColor: '#9a3412',
    };
  }
  return {
    background: 'linear-gradient(90deg, #9f1239 0%, #e11d48 55%, #fda4af 100%)',
    label: 'Just Started · <25%',
    badgeBg: '#ffe4e6',
    badgeColor: '#9f1239',
  };
}

function getUnitBucket(project) {
  const unit = String(project?.unit || '').toLowerCase();
  const cat = String(project?.category || '').toLowerCase();

  if (
    cat.includes('water') ||
    unit.includes('liter') ||
    unit.includes('litre') ||
    unit.includes('l ') ||
    unit.includes('kl') ||
    unit.includes('gallon') ||
    unit.includes('m3')
  ) {
    return 'water';
  }
  if (
    unit.includes('acre') ||
    unit.includes('hectare') ||
    unit.includes('ha') ||
    unit.includes('sq') ||
    unit.includes('land')
  ) {
    return 'land';
  }
  if (
    cat.includes('tree') ||
    unit.includes('tree') ||
    unit.includes('sapling') ||
    unit.includes('plant')
  ) {
    return 'trees';
  }
  return 'other';
}

function normalizeRegion(location) {
  const raw = String(location || '').trim();
  if (!raw) return 'Unspecified';
  if (raw.length > 28) return 'Other Region';

  const parts = raw.split(',');
  let region = (parts[parts.length - 1] || raw).trim();
  region = region.replace(/\b\w/g, (c) => c.toUpperCase());

  const lower = region.toLowerCase();
  if (lower === 'bangalore' || lower === 'bengaluru' || lower === 'bengaluru urban') {
    return 'Bengaluru';
  }
  return region;
}

function Projects({ user, initialStatus = 'all' }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [historyVersion, setHistoryVersion] = useState(0);

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [regionFilter, setRegionFilter] = useState('all');
  const [progressFilter, setProgressFilter] = useState('all');
  const [unitFilter, setUnitFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState(() => {
    const stored =
      typeof window !== 'undefined'
        ? window.sessionStorage.getItem('terrasync:projectsStatus')
        : null;
    const candidate =
      initialStatus && initialStatus !== 'all'
        ? initialStatus
        : stored || initialStatus || 'all';
    return STATUS_TABS.some((tab) => tab.key === candidate)
      ? candidate
      : 'all';
  });
  const [sortBy, setSortBy] = useState('newest');
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const dropdownRef = useRef(null);

  const role = user?.role?.toLowerCase();
  const isAdmin = role === 'admin';
  const isManager = role === 'project_manager';
  const canAdd = isAdmin || isManager;

  const showToast = (type, text) => {
    setToast({ type, text });
    window.clearTimeout(showToast._t);
    showToast._t = window.setTimeout(() => setToast(null), 4200);
  };

  const canEdit = (project) => {
    if (!project) return false;
    if (isAdmin) return true;
    if (isManager) {
      const userId = user?.id ?? user?.userId;
      return (
        userId != null &&
        project.assigned_to != null &&
        String(project.assigned_to) === String(userId)
      );
    }
    return false;
  };

  const fetchProjects = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await apiRequest('/projects');
      setProjects(Array.isArray(data) ? data : data.projects || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  useEffect(() => {
    const onDocClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (openDropdown) setOpenDropdown(null);
        if (filterSheetOpen) setFilterSheetOpen(false);
        else setSelectedProjectId(null);
        if (showForm && !saving) setShowForm(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openDropdown, filterSheetOpen, showForm, saving]);

  useEffect(() => {
    if (STATUS_TABS.some((tab) => tab.key === initialStatus)) {
      setStatusFilter(initialStatus);
    }
  }, [initialStatus]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (formError) setFormError('');
  };

  const editingProject = useMemo(
    () =>
      editingId != null
        ? projects.find((item) => String(item.id) === String(editingId)) || null
        : null,
    [projects, editingId]
  );

  const openAddForm = () => {
    if (!canAdd) return;
    setForm({ ...emptyForm });
    setEditingId(null);
    setFormError('');
    setError('');
    setShowForm(true);
  };

  const openEditForm = (project) => {
    if (!canEdit(project)) return;
    setForm({
      name: project.name || '',
      description: project.description || '',
      category: project.category || 'Tree Plantation',
      location: project.location || '',
      assigned_to: project.assigned_to ?? '',
      target_value: project.target_value ?? '',
      achieved_value: project.achieved_value ?? '0',
      unit: project.unit || 'trees',
      start_date: project.start_date ? String(project.start_date).slice(0, 10) : '',
      end_date: project.end_date ? String(project.end_date).slice(0, 10) : '',
      budget: project.budget ?? '',
      status: project.status || 'planned',
      remarks: '',
    });
    setEditingId(project.id);
    setFormError('');
    setError('');
    setShowForm(true);
  };

  const previewTarget = Number(form.target_value) || 0;
  const previewAchieved = Number(form.achieved_value) || 0;
  const previewPct =
    previewTarget > 0
      ? Math.min(100, Math.round((previewAchieved / previewTarget) * 1000) / 10)
      : 0;

  /* ============ PATCH A: handleSubmit with exact before/after change tracking + remarks ============ */
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (editingId) {
      if (!editingProject || !canEdit(editingProject)) {
        setFormError('You are not authorized to edit this project.');
        return;
      }
    } else if (!canAdd) {
      setFormError('You are not authorized to create projects.');
      return;
    }

    if (!form.name.trim() || form.name.trim().length < 3) {
      setFormError('Project name must be at least 3 characters.');
      return;
    }
    if (!form.location.trim() || form.location.trim().length < 2) {
      setFormError('Please enter a valid location.');
      return;
    }
    if (!form.unit.trim()) {
      setFormError('Please enter a unit (e.g. trees, kg, species).');
      return;
    }
    if (!form.start_date || !form.end_date) {
      setFormError('Start date and End date are required.');
      return;
    }

    const targetNum = Number(form.target_value);
    const achievedNum = Number(form.achieved_value);
    const budgetNum = Number(form.budget);

    if (!Number.isFinite(targetNum) || targetNum <= 0) {
      setFormError('Target value must be greater than 0.');
      return;
    }
    if (!Number.isFinite(achievedNum) || achievedNum < 0) {
      setFormError('Achieved value cannot be negative.');
      return;
    }
    if (achievedNum > targetNum) {
      setFormError(
        `Achieved value (${formatNumber(achievedNum)}) cannot exceed Target value (${formatNumber(targetNum)}).`
      );
      return;
    }

    const prevAchieved = editingProject ? Number(editingProject.achieved_value) || 0 : null;
    const prevTarget = editingProject ? Number(editingProject.target_value) || 0 : null;

    if (editingProject) {
      if (achievedNum < prevAchieved) {
        setFormError(
          `Achieved value cannot be reduced from ${formatNumber(prevAchieved)} to ${formatNumber(achievedNum)}.`
        );
        return;
      }

      if (targetNum < prevAchieved) {
        setFormError(
          `Target value cannot be less than the achieved value (${formatNumber(prevAchieved)} ${form.unit}).`
        );
        return;
      }

      if (prevTarget > 0 && targetNum < prevTarget && prevAchieved >= prevTarget) {
        setFormError(
          `Target value cannot be reduced after reaching ${formatNumber(prevTarget)}.`
        );
        return;
      }
    }

    setSaving(true);

    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        category: form.category,
        location: form.location.trim(),
        target_value: targetNum,
        achieved_value: achievedNum,
        unit: form.unit.trim(),
        start_date: form.start_date,
        end_date: form.end_date,
        budget: Number.isFinite(budgetNum) ? budgetNum : 0,
        status: form.status,
      };

      if (isManager) {
        delete payload.assigned_to;
      } else {
        const assignedValue = String(form.assigned_to ?? '').trim();
        if (assignedValue === '') {
          payload.assigned_to = null;
        } else {
          const assignedId = Number(assignedValue);
          if (!Number.isInteger(assignedId) || assignedId <= 0) {
            setFormError('Enter a valid project manager user ID.');
            setSaving(false);
            return;
          }
          payload.assigned_to = assignedId;
        }
      }

      // Track structured before -> after changes for Progress History
      const changes = [];
      const changeDetails = [];

      if (editingId && editingProject) {
        const old = editingProject;
        const trimStr = (v) => String(v ?? '').trim();

        if (trimStr(old.name) !== form.name.trim()) {
          changes.push(`Name: "${old.name}" → "${form.name.trim()}"`);
          changeDetails.push({
            field: 'Name',
            from: old.name || '—',
            to: form.name.trim(),
            delta: null,
          });
        }
        if (trimStr(old.category) !== form.category) {
          changes.push(`Category: ${old.category} → ${form.category}`);
          changeDetails.push({
            field: 'Category',
            from: old.category || '—',
            to: form.category,
            delta: null,
          });
        }
        if (trimStr(old.location) !== form.location.trim()) {
          changes.push(`Location: ${old.location} → ${form.location.trim()}`);
          changeDetails.push({
            field: 'Location',
            from: old.location || '—',
            to: form.location.trim(),
            delta: null,
          });
        }
        if (prevTarget !== targetNum) {
          changes.push(`Target: ${formatNumber(prevTarget)} → ${formatNumber(targetNum)}`);
          changeDetails.push({
            field: 'Target',
            from: formatNumber(prevTarget),
            to: formatNumber(targetNum),
            delta: Math.round((targetNum - prevTarget) * 10) / 10,
          });
        }
        if (prevAchieved !== achievedNum) {
          changes.push(`Achieved: ${formatNumber(prevAchieved)} → ${formatNumber(achievedNum)}`);
          changeDetails.push({
            field: 'Achieved',
            from: formatNumber(prevAchieved),
            to: formatNumber(achievedNum),
            delta: Math.round((achievedNum - prevAchieved) * 10) / 10,
          });
        }
        if (trimStr(old.unit) !== form.unit.trim()) {
          changes.push(`Unit: ${old.unit} → ${form.unit.trim()}`);
          changeDetails.push({
            field: 'Unit',
            from: old.unit || '—',
            to: form.unit.trim(),
            delta: null,
          });
        }
        if (trimStr(old.start_date).slice(0, 10) !== form.start_date) {
          changes.push(`Start date: ${formatDate(old.start_date)} → ${formatDate(form.start_date)}`);
          changeDetails.push({
            field: 'Start Date',
            from: formatDate(old.start_date),
            to: formatDate(form.start_date),
            delta: null,
          });
        }
        if (trimStr(old.end_date).slice(0, 10) !== form.end_date) {
          changes.push(`End date: ${formatDate(old.end_date)} → ${formatDate(form.end_date)}`);
          changeDetails.push({
            field: 'End Date',
            from: formatDate(old.end_date),
            to: formatDate(form.end_date),
            delta: null,
          });
        }
        if (Number(old.budget || 0) !== (Number.isFinite(budgetNum) ? budgetNum : 0)) {
          const oldBudget = Number(old.budget || 0);
          const newBudget = Number.isFinite(budgetNum) ? budgetNum : 0;
          changes.push(`Budget: ₹${formatNumber(oldBudget)} → ₹${formatNumber(newBudget)}`);
          changeDetails.push({
            field: 'Budget',
            from: `₹${formatNumber(oldBudget)}`,
            to: `₹${formatNumber(newBudget)}`,
            delta: null,
          });
        }
        if (trimStr(old.status) !== form.status) {
          changes.push(`Status: ${old.status} → ${form.status}`);
          changeDetails.push({
            field: 'Status',
            from: String(old.status || '—').replace('_', ' '),
            to: String(form.status).replace('_', ' '),
            delta: null,
          });
        }
        if (trimStr(old.description) !== form.description.trim()) {
          changes.push('Description updated');
          changeDetails.push({
            field: 'Description',
            from: old.description ? 'Previous text' : 'Empty',
            to: 'Updated',
            delta: null,
          });
        }
        if (!isManager) {
          const oldAssigned = old.assigned_to != null ? String(old.assigned_to) : '';
          const newAssigned = String(form.assigned_to ?? '').trim();
          if (oldAssigned !== newAssigned) {
            changes.push(
              `Assigned manager: ${oldAssigned || 'Unassigned'} → ${newAssigned || 'Unassigned'}`
            );
            changeDetails.push({
              field: 'Assigned Manager',
              from: oldAssigned || 'Unassigned',
              to: newAssigned || 'Unassigned',
              delta: null,
            });
          }
        }

        // Preserve BOTH user's remark AND the exact changes in payload
        const customRemark = form.remarks.trim();
        if (customRemark && changes.length > 0) {
          payload.remarks = `${customRemark} — ${changes.join('; ')}`;
        } else if (customRemark) {
          payload.remarks = customRemark;
        } else if (changes.length > 0) {
          payload.remarks = `Updated: ${changes.join('; ')}`;
        }
      } else if (editingId && form.remarks.trim()) {
        payload.remarks = form.remarks.trim();
      }

      if (editingId) {
        await apiRequest(`/projects/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('success', 'Project updated successfully!');
        setHistoryVersion((v) => v + 1);

        // Persist local history entry with prevTarget, prevAchieved, structured changes & remark
        try {
          const key = `terrasync:project-history:${editingId}`;
          const prev = JSON.parse(localStorage.getItem(key) || '[]');
          const entry = {
            id: `local-${Date.now()}`,
            date: new Date().toISOString(),
            remark: form.remarks.trim() || payload.remarks || 'Project updated',
            achieved: achievedNum,
            target: targetNum,
            prevAchieved,
            prevTarget,
            unit: form.unit.trim(),
            status: form.status,
            user: user?.name || user?.full_name || 'You',
            changes: changeDetails,
          };
          localStorage.setItem(
            key,
            JSON.stringify(
              [entry, ...(Array.isArray(prev) ? prev : [])].slice(0, 50)
            )
          );
        } catch {
          /* localStorage unavailable */
        }
      } else {
        await apiRequest('/projects', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('success', 'Project created successfully!');
      }

      setShowForm(false);
      setForm({ ...emptyForm });
      setEditingId(null);
      await fetchProjects();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  /* ============ PATCH C: handleDelete with localStorage cleanup ============ */
  const handleDelete = async (id) => {
    if (!isAdmin) {
      setError('Only administrators can delete projects.');
      return;
    }
    if (!window.confirm('Are you sure you want to delete this project?')) return;

    try {
      setError('');
      await apiRequest(`/projects/${id}`, { method: 'DELETE' });

      // Clean up local progress history for this project
      try {
        localStorage.removeItem(`terrasync:project-history:${id}`);
      } catch {
        /* ignore */
      }

      showToast('success', 'Project deleted successfully!');
      if (String(selectedProjectId) === String(id)) {
        setSelectedProjectId(null);
      }
      await fetchProjects();
    } catch (err) {
      setError(err.message);
    }
  };

  const getProgress = (project) => {
    const target = Number(project.target_value);
    const achieved = Number(project.achieved_value);
    if (!target || target <= 0) return 0;
    return Math.min((achieved / target) * 100, 100);
  };

  const availableCategories = useMemo(() => {
    const set = new Set(CATEGORIES);
    projects.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [projects]);

  const availableRegions = useMemo(() => {
    const set = new Set();
    projects.forEach((p) => {
      const region = normalizeRegion(p.location);
      if (region) set.add(region);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [projects]);

  const baseFiltered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return projects.filter((project) => {
      const matchesSearch =
        !q ||
        project.name?.toLowerCase().includes(q) ||
        project.location?.toLowerCase().includes(q) ||
        project.category?.toLowerCase().includes(q) ||
        project.unit?.toLowerCase().includes(q);

      const matchesCategory =
        categoryFilter === 'all' || project.category === categoryFilter;

      const matchesRegion =
        regionFilter === 'all' ||
        normalizeRegion(project.location).toLowerCase() ===
          regionFilter.toLowerCase();

      const pct = getProgress(project);
      const matchesProgress =
        progressFilter === 'all' ||
        (progressFilter === 'high' && pct > 75) ||
        (progressFilter === 'mid' && pct >= 25 && pct <= 75) ||
        (progressFilter === 'low' && pct < 25);

      const matchesUnit =
        unitFilter === 'all' || getUnitBucket(project) === unitFilter;

      return (
        matchesSearch &&
        matchesCategory &&
        matchesRegion &&
        matchesProgress &&
        matchesUnit
      );
    });
  }, [
    projects,
    searchTerm,
    categoryFilter,
    regionFilter,
    progressFilter,
    unitFilter,
  ]);

  const statusCounts = useMemo(() => {
    const counts = {
      all: baseFiltered.length,
      planned: 0,
      ongoing: 0,
      completed: 0,
      on_hold: 0,
      delayed: 0,
    };
    baseFiltered.forEach((p) => {
      if (counts[p.status] !== undefined) counts[p.status] += 1;
      if (isProjectDelayed(p)) counts.delayed += 1;
    });
    return counts;
  }, [baseFiltered]);

  const filteredProjects = useMemo(() => {
    return baseFiltered
      .filter((project) => {
        if (statusFilter === 'all') return true;
        if (statusFilter === 'delayed') return isProjectDelayed(project);
        return project.status === statusFilter;
      })
      .sort((a, b) => {
        if (sortBy === 'name') return (a.name || '').localeCompare(b.name || '');
        if (sortBy === 'progress') return getProgress(b) - getProgress(a);
        if (sortBy === 'target') return Number(b.target_value) - Number(a.target_value);
        return Number(b.id) - Number(a.id);
      });
  }, [baseFiltered, statusFilter, sortBy]);

  const selectedProject = useMemo(
    () => projects.find((p) => String(p.id) === String(selectedProjectId)) || null,
    [projects, selectedProjectId]
  );

  const activeFilterCount =
    (statusFilter !== 'all' ? 1 : 0) +
    (categoryFilter !== 'all' ? 1 : 0) +
    (regionFilter !== 'all' ? 1 : 0) +
    (progressFilter !== 'all' ? 1 : 0) +
    (unitFilter !== 'all' ? 1 : 0) +
    (sortBy !== 'newest' ? 1 : 0);

  const hasActiveFilters = searchTerm.trim() !== '' || activeFilterCount > 0;

  const clearFilters = () => {
    setSearchTerm('');
    setCategoryFilter('all');
    setRegionFilter('all');
    setProgressFilter('all');
    setUnitFilter('all');
    setStatusFilter('all');
    setSortBy('newest');
    setOpenDropdown(null);
  };

  const currentSortOption =
    SORT_OPTIONS.find((opt) => opt.value === sortBy) || SORT_OPTIONS[0];

  return (
    <div className="projects-container">
      {toast && (
        <div className={`projects-toast projects-toast--${toast.type}`} role="status">
          <span className="projects-toast__icon">
            {toast.type === 'success' ? (
              <CheckCircle2 size={18} />
            ) : (
              <AlertTriangle size={18} />
            )}
          </span>
          <span className="projects-toast__text">{toast.text}</span>
          <button
            type="button"
            className="projects-toast__close"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
          >
            <X size={15} />
          </button>
        </div>
      )}

      <section className="projects-banner">
        <div className="projects-banner__left">
          <h2>Projects</h2>
          <p>Browse, filter, and manage all ecological restoration projects.</p>
        </div>

        <div className="projects-banner__right">
          <div className="banner-telemetry">
            <span className="banner-telemetry__eyebrow">
              <Sun size={13} />
              ACTIVE MONITORING
            </span>
            <span className="banner-telemetry__date">
              {new Date().toLocaleDateString('en-IN', {
                weekday: 'short',
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })}
            </span>
          </div>

          <div className="project-actions">
            <button type="button" className="refresh-btn" onClick={fetchProjects}>
              <RefreshCw size={14} />
              <span>Refresh</span>
            </button>

            {canAdd && (
              <button type="button" className="add-btn" onClick={openAddForm}>
                <Plus size={16} />
                <span>New</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {error && (
        <div className="projects-alert projects-alert--error">
          <AlertTriangle size={16} />
          <span>{error}</span>
          <button
            type="button"
            className="projects-alert__close"
            onClick={() => setError('')}
          >
            ✕
          </button>
        </div>
      )}

      <section className="filter-deck" ref={dropdownRef}>
        <div className="filter-top-row">
          <div className="search-box">
            <Search size={16} className="search-icon" />
            <input
              id="projects-search-input"
              type="text"
              className="search-input"
              placeholder="Search projects, locations, units..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button
                type="button"
                className="search-clear"
                onClick={() => setSearchTerm('')}
                title="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          <div className="filter-dropdown-wrap desktop-only-filter">
            <button
              type="button"
              className={`filter-select-box ${openDropdown === 'sort' ? 'is-open' : ''}`}
              onClick={() =>
                setOpenDropdown((prev) => (prev === 'sort' ? null : 'sort'))
              }
              aria-expanded={openDropdown === 'sort'}
            >
              <span className="filter-select-icon filter-select-icon--blue">
                <ArrowUpDown size={15} />
              </span>
              <div className="filter-select-stack">
                <span className="filter-select-label">Sort By</span>
                <span className="filter-select-value">
                  {currentSortOption.label}
                </span>
              </div>
              <ChevronDown size={14} className="filter-select-chevron" />
            </button>

            {openDropdown === 'sort' && (
              <div className="filter-menu" role="listbox">
                <div className="filter-menu__head">SORT ORDER</div>
                {SORT_OPTIONS.map((opt) => {
                  const active = sortBy === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      className={`filter-menu__item ${active ? 'active' : ''}`}
                      onClick={() => {
                        setSortBy(opt.value);
                        setOpenDropdown(null);
                      }}
                    >
                      <div>
                        <strong>{opt.label}</strong>
                        <small>{opt.hint}</small>
                      </div>
                      {active && <Check size={14} />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="filter-dropdown-wrap desktop-only-filter">
            <button
              type="button"
              className={`filter-select-box ${openDropdown === 'region' ? 'is-open' : ''}`}
              onClick={() =>
                setOpenDropdown((prev) => (prev === 'region' ? null : 'region'))
              }
              aria-expanded={openDropdown === 'region'}
            >
              <span className="filter-select-icon filter-select-icon--amber">
                <MapPin size={15} />
              </span>
              <div className="filter-select-stack">
                <span className="filter-select-label">Region / Zone</span>
                <span className="filter-select-value">
                  {regionFilter === 'all' ? 'All Regions' : regionFilter}
                </span>
              </div>
              <ChevronDown size={14} className="filter-select-chevron" />
            </button>

            {openDropdown === 'region' && (
              <div className="filter-menu filter-menu--region" role="listbox">
                <div className="filter-menu__head">ZONE</div>
                <button
                  type="button"
                  className={`filter-menu__item ${regionFilter === 'all' ? 'active' : ''}`}
                  onClick={() => {
                    setRegionFilter('all');
                    setOpenDropdown(null);
                  }}
                >
                  <div>
                    <strong>All Regions</strong>
                    <small>Show every zone</small>
                  </div>
                  {regionFilter === 'all' && <Check size={14} />}
                </button>
                {availableRegions.map((region) => {
                  const active = regionFilter === region;
                  return (
                    <button
                      key={region}
                      type="button"
                      className={`filter-menu__item ${active ? 'active' : ''}`}
                      onClick={() => {
                        setRegionFilter(region);
                        setOpenDropdown(null);
                      }}
                    >
                      <div>
                        <strong>{region}</strong>
                      </div>
                      {active && <Check size={14} />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            className={`mobile-filter-btn ${activeFilterCount > 0 ? 'has-active' : ''}`}
            onClick={() => setFilterSheetOpen(true)}
          >
            <SlidersHorizontal size={16} />
            <span>Filter</span>
            {activeFilterCount > 0 && (
              <span className="mobile-filter-count">{activeFilterCount}</span>
            )}
          </button>

          <button
            type="button"
            className={`reset-btn desktop-only-filter ${hasActiveFilters ? 'is-dirty' : ''}`}
            onClick={clearFilters}
          >
            <RotateCcw size={13} />
            <span>Reset Filters</span>
          </button>
        </div>

        <div className="filter-divider" />

        <div className="desktop-filter-extra">
          <div className="filter-row-line">
            <span className="filter-row-tag">Status</span>
            <div className="status-pills">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className={`status-pill ${statusFilter === tab.key ? 'active' : ''}`}
                  onClick={() => setStatusFilter(tab.key)}
                >
                  {tab.color && (
                    <span className="pill-dot" style={{ background: tab.color }} />
                  )}
                  <span>{tab.label}</span>
                  <span className="pill-count">{statusCounts[tab.key] ?? 0}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="filter-row-line">
            <span className="filter-row-tag">Category</span>
            <div className="category-row">
              {availableCategories.map((cat) => {
                const theme = getCategoryTheme(cat);
                const isActive = categoryFilter === cat;
                const isOther = cat.toLowerCase() === 'other';
                return (
                  <button
                    key={cat}
                    type="button"
                    className={`cat-chip ${isActive ? 'active' : ''}`}
                    style={
                      isActive
                        ? { background: theme.bar, color: '#fff', borderColor: theme.bar }
                        : {
                            background: isOther ? '#f3f7f4' : theme.bg,
                            color: isOther ? '#274d3d' : theme.color,
                            borderColor: isOther ? '#cbded2' : theme.border,
                          }
                    }
                    onClick={() => setCategoryFilter(cat)}
                  >
                    {getCategoryIcon(cat)}
                    <span>{isOther ? 'Other' : cat}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="filter-row-line">
            <span className="filter-row-tag">Progress</span>
            <div className="progress-pills">
              {PROGRESS_FILTERS.map((item) => {
                const active = progressFilter === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    className={`prog-pill prog-pill--${item.tone} ${active ? 'active' : ''}`}
                    onClick={() => setProgressFilter(item.key)}
                  >
                    {item.icon}
                    <span className="prog-pill__label">{item.label}</span>
                    {item.mono && (
                      <span className="prog-pill__mono">{item.mono}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="filter-row-line filter-row-line--units">
            <span className="filter-row-tag">Resource</span>
            <div className="unit-pills">
              {UNIT_FILTERS.map((item) => {
                const active = unitFilter === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    className={`unit-pill ${active ? 'active' : ''}`}
                    style={
                      active
                        ? {
                            background: item.activeBg,
                            color: '#ffffff',
                            borderColor: item.activeBg,
                          }
                        : {
                            background: item.bg,
                            color: item.color,
                            borderColor: item.border,
                          }
                    }
                    onClick={() =>
                      setUnitFilter((prev) => (prev === item.key ? 'all' : item.key))
                    }
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <div className="results-meta">
        <span>
          Showing <strong>{filteredProjects.length}</strong> of{' '}
          <strong>{projects.length}</strong> projects
        </span>
        <span className="results-hint">Tap a card for details</span>
      </div>

      {loading ? (
        <div className="projects-loading-state">
          <span className="history-spinner" />
          <p>Loading projects...</p>
        </div>
      ) : (
        <>
          <div className="projects-grid">
            {filteredProjects.map((project) => {
              const progress = getProgress(project);
              const delayed = isProjectDelayed(project);
              const theme = getCategoryTheme(project.category);
              const barTone = getProgressBarStyle(progress);
              const statusLabel = (project.status || 'planned').replace('_', ' ');

              return (
                <article
                  key={project.id}
                  className="project-card"
                  style={{
                    '--card-bg': theme.bg,
                    '--card-border': theme.border,
                    '--accent-bar': theme.bar,
                    '--cat-color': theme.color,
                  }}
                  onClick={() => setSelectedProjectId(project.id)}
                  tabIndex={0}
                  role="button"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedProjectId(project.id);
                    }
                  }}
                >
                  <div>
                    <div className="card-top">
                      <span className="card-category">{project.category || 'PROJECT'}</span>
                      <div className="card-badges">
                        {delayed && <span className="status-badge badge-delayed">Delayed</span>}
                        <span className={`status-badge badge-${project.status}`}>
                          {statusLabel}
                        </span>
                      </div>
                    </div>

                    <h3 className="card-title">{project.name}</h3>

                    <div className="card-location">
                      <MapPin size={14} />
                      <span>{project.location || 'Location TBD'}</span>
                    </div>
                  </div>

                  <div className="card-metrics">
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${progress}%`,
                          background: barTone.background,
                        }}
                      />
                    </div>

                    <div className="metric-row">
                      <span className="metric-percent">{formatPercent(progress)}</span>
                      <span className="metric-fraction">
                        {formatNumber(project.achieved_value)} /{' '}
                        {formatNumber(project.target_value)} {project.unit}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {!filteredProjects.length && (
            <div className="empty-projects">
              <h3>No matching projects found</h3>
              <p>Try changing your search or clearing the filters.</p>
              {hasActiveFilters && (
                <button type="button" className="reset-btn" onClick={clearFilters}>
                  <RotateCcw size={14} />
                  <span>Clear filters</span>
                </button>
              )}
            </div>
          )}
        </>
      )}

      {filterSheetOpen && (
        <div
          className="filter-sheet-overlay"
          onClick={() => setFilterSheetOpen(false)}
        >
          <div
            className="filter-sheet"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Filter projects"
          >
            <div className="filter-sheet__header">
              <div>
                <span className="filter-sheet__eyebrow">REFINE LIST</span>
                <h3>Filter Projects</h3>
              </div>
              <button
                type="button"
                className="filter-sheet__close"
                onClick={() => setFilterSheetOpen(false)}
                aria-label="Close filter"
              >
                <X size={18} />
              </button>
            </div>

            <div className="filter-sheet__body">
              <div className="filter-group">
                <label className="filter-group__label">Status</label>
                <div className="filter-sheet-pills">
                  {STATUS_TABS.map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      className={`status-pill ${statusFilter === tab.key ? 'active' : ''}`}
                      onClick={() => setStatusFilter(tab.key)}
                    >
                      {tab.color && (
                        <span className="pill-dot" style={{ background: tab.color }} />
                      )}
                      <span>{tab.label}</span>
                      <span className="pill-count">{statusCounts[tab.key] ?? 0}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="filter-group">
                <label className="filter-group__label">Category</label>
                <div className="filter-sheet-cats">
                  <button
                    type="button"
                    className={`cat-chip ${categoryFilter === 'all' ? 'active' : ''}`}
                    onClick={() => setCategoryFilter('all')}
                  >
                    All Categories
                  </button>
                  {availableCategories.map((cat) => {
                    const theme = getCategoryTheme(cat);
                    const isActive = categoryFilter === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        className={`cat-chip ${isActive ? 'active' : ''}`}
                        style={
                          isActive
                            ? { background: theme.bar, color: '#fff', borderColor: theme.bar }
                            : { background: theme.bg, color: theme.color, borderColor: theme.border }
                        }
                        onClick={() => setCategoryFilter(cat)}
                      >
                        {getCategoryIcon(cat)}
                        <span>{cat}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="filter-group">
                <label className="filter-group__label">Progress</label>
                <div className="filter-sheet-pills">
                  {PROGRESS_FILTERS.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      className={`prog-pill prog-pill--${item.tone} ${
                        progressFilter === item.key ? 'active' : ''
                      }`}
                      onClick={() => setProgressFilter(item.key)}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="filter-group">
                <label className="filter-group__label">Unit / Resource</label>
                <div className="filter-sheet-pills">
                  {UNIT_FILTERS.map((item) => {
                    const active = unitFilter === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        className={`unit-pill ${active ? 'active' : ''}`}
                        style={
                          active
                            ? {
                                background: item.activeBg,
                                color: '#ffffff',
                                borderColor: item.activeBg,
                              }
                            : {
                                background: item.bg,
                                color: item.color,
                                borderColor: item.border,
                              }
                        }
                        onClick={() =>
                          setUnitFilter((prev) =>
                            prev === item.key ? 'all' : item.key
                          )
                        }
                      >
                        {item.icon}
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="filter-group">
                <label className="filter-group__label" htmlFor="mobile-region">
                  Region / Zone
                </label>
                <select
                  id="mobile-region"
                  className="select-control filter-sheet-select"
                  value={regionFilter}
                  onChange={(e) => setRegionFilter(e.target.value)}
                >
                  <option value="all">All Regions</option>
                  {availableRegions.map((region) => (
                    <option key={region} value={region}>
                      {region}
                    </option>
                  ))}
                </select>
              </div>

              <div className="filter-group">
                <label className="filter-group__label" htmlFor="mobile-sort">
                  Sort By
                </label>
                <select
                  id="mobile-sort"
                  className="select-control filter-sheet-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="newest">Newest First</option>
                  <option value="name">Name A–Z</option>
                  <option value="progress">Highest Progress</option>
                  <option value="target">Highest Target</option>
                </select>
              </div>
            </div>

            <div className="filter-sheet__footer">
              <button
                type="button"
                className="filter-sheet__reset"
                onClick={clearFilters}
              >
                <RotateCcw size={14} />
                <span>Reset</span>
              </button>
              <button
                type="button"
                className="filter-sheet__apply"
                onClick={() => setFilterSheetOpen(false)}
              >
                Show {filteredProjects.length}{' '}
                {filteredProjects.length === 1 ? 'Project' : 'Projects'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============ CENTERED PROJECT DETAILS MODAL ============ */}
      {selectedProject && (
        <div
          className="project-detail-overlay"
          onClick={() => setSelectedProjectId(null)}
        >
          <div
            className="project-detail-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Project Details"
          >
            {(() => {
              const progress = getProgress(selectedProject);
              const delayed = isProjectDelayed(selectedProject);
              const theme = getCategoryTheme(selectedProject.category);
              const barTone = getProgressBarStyle(progress);
              const statusLabel = (selectedProject.status || 'planned').replace('_', ' ');
              const editable = canEdit(selectedProject);

              return (
                <>
                  <div
                    className="drawer-header"
                    style={{
                      background: `linear-gradient(135deg, #083325 0%, ${theme.bar} 100%)`,
                    }}
                  >
                    <div className="drawer-header__top">
                      <div className="drawer-kicker">
                        <span className="drawer-category-pill">
                          {selectedProject.category || 'PROJECT'}
                        </span>
                        <span className={`status-badge badge-${selectedProject.status}`}>
                          {statusLabel}
                        </span>
                        {delayed && (
                          <span className="status-badge badge-delayed">Delayed</span>
                        )}
                      </div>

                      <div className="drawer-header__controls">
                        <button
                          type="button"
                          className="drawer-close"
                          onClick={() => setSelectedProjectId(null)}
                          aria-label="Close details"
                        >
                          <X size={18} />
                        </button>
                      </div>
                    </div>

                    <h2 className="drawer-title">{selectedProject.name}</h2>

                    <div className="drawer-location">
                      <MapPin size={15} />
                      <span>{selectedProject.location || 'Location not specified'}</span>
                    </div>
                  </div>

                  <div className="drawer-body">
                    <div className="kpi-grid">
                      <div className="kpi-box">
                        <div className="kpi-label">Completion</div>
                        <div className="kpi-value">{formatPercent(progress)}</div>
                        <div className="kpi-sub">Current progress</div>
                      </div>

                      <div className="kpi-box">
                        <div className="kpi-label">Achieved / Target</div>
                        <div className="kpi-value kpi-value--sm">
                          {formatNumber(selectedProject.achieved_value)} /{' '}
                          {formatNumber(selectedProject.target_value)}
                        </div>
                        <div className="kpi-sub">{selectedProject.unit || 'units'}</div>
                      </div>

                      <div className="kpi-box">
                        <div className="kpi-label">Budget</div>
                        <div className="kpi-value kpi-value--sm">
                          ₹{formatNumber(selectedProject.budget || 0)}
                        </div>
                        <div className="kpi-sub">Allocated funds</div>
                      </div>
                    </div>

                    <div className="detail-section">
                      <div className="detail-section__head">
                        <h4>Restoration Progress</h4>
                        <span
                          className="progress-tier-badge"
                          style={{
                            background: barTone.badgeBg,
                            color: barTone.badgeColor,
                          }}
                        >
                          {barTone.label}
                        </span>
                      </div>
                      <div className="detail-progress-large">
                        <div
                          className="progress-fill"
                          style={{
                            width: `${progress}%`,
                            background: barTone.background,
                          }}
                        />
                      </div>
                      <div className="detail-progress-labels">
                        <span>
                          Achieved: {formatNumber(selectedProject.achieved_value)}{' '}
                          {selectedProject.unit}
                        </span>
                        <span>
                          Goal: {formatNumber(selectedProject.target_value)}{' '}
                          {selectedProject.unit}
                        </span>
                      </div>
                    </div>

                    <div className="detail-section">
                      <h4>Project Details</h4>
                      <div className="detail-meta-grid">
                        <div className="detail-meta-item">
                          <span className="detail-meta-icon">
                            <Calendar size={15} />
                          </span>
                          <div>
                            <small>Start Date</small>
                            <strong>{formatDate(selectedProject.start_date)}</strong>
                          </div>
                        </div>

                        <div className="detail-meta-item">
                          <span className="detail-meta-icon">
                            <Clock size={15} />
                          </span>
                          <div>
                            <small>End Date</small>
                            <strong>{formatDate(selectedProject.end_date)}</strong>
                          </div>
                        </div>

                        <div className="detail-meta-item">
                          <span className="detail-meta-icon">
                            <User size={15} />
                          </span>
                          <div>
                            <small>Assigned To</small>
                            <strong>
  {selectedProject.assigned_to_name ||
    (selectedProject.assigned_to != null
      ? `Manager #${selectedProject.assigned_to}`
      : 'Unassigned')}
</strong>
                          </div>
                        </div>

                        <div className="detail-meta-item">
                          <span className="detail-meta-icon">
                            <Layers size={15} />
                          </span>
                          <div>
                            <small>Project ID</small>
                            <strong>TS-{selectedProject.id}</strong>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="detail-section">
                      <h4>Overview</h4>
                      <p className="detail-description">
                        {selectedProject.description ||
                          'No description provided for this restoration initiative yet.'}
                      </p>
                    </div>

                    {(editable || isAdmin) && (
                      <div className="drawer-actions">
                        {editable && (
                          <button
                            type="button"
                            className="btn-primary"
                            onClick={() => openEditForm(selectedProject)}
                          >
                            <Pencil size={16} />
                            <span>Edit Project</span>
                          </button>
                        )}

                        {isAdmin && (
                          <button
                            type="button"
                            className="btn-danger"
                            onClick={() => handleDelete(selectedProject.id)}
                          >
                            <Trash2 size={16} />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* ============ PATCH B: pass full project object ============ */}
                    <div className="detail-section detail-history-wrap">
                      <ProgressHistory
                        key={`${selectedProject.id}-${historyVersion}`}
                        projectId={selectedProject.id}
                        project={selectedProject}
                      />
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {showForm && canAdd && (
        <div
          className="modal-overlay"
          onClick={() => !saving && setShowForm(false)}
        >
          <div
            className="modal-content project-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div
              className="project-modal__header"
              style={{
                background: `linear-gradient(135deg, #06281d 0%, #0e573d 100%)`,
              }}
            >
              <div>
                <span className="modal-eyebrow">
                  ✦ PROJECT WORKSPACE · {form.category.toUpperCase()}
                </span>
                <h3>{editingId ? 'Edit Project' : 'Create New Project'}</h3>
              </div>
              <button
                type="button"
                className="close-modal-btn"
                onClick={() => setShowForm(false)}
                aria-label="Close form"
              >
                <X size={18} />
              </button>
            </div>

            <form className="project-form" onSubmit={handleSubmit} noValidate>
              <div className="form-section form-section--core">
                <div className="form-section__title">
                  <span className="section-badge section-badge--forest">
                    <FileText size={15} />
                  </span>
                  <span>Core Information</span>
                </div>

                <div className="form-grid">
                  <label className="form-field form-field--wide">
                    <span>Project Name *</span>
                    <input
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      minLength="3"
                      maxLength="200"
                      placeholder="e.g. Cubbon Park Canopy Restoration"
                      required
                    />
                  </label>

                  <label className="form-field">
                    <span>Category *</span>
                    <select
                      name="category"
                      value={form.category}
                      onChange={handleChange}
                      required
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="form-field">
                    <span>Location *</span>
                    <input
                      name="location"
                      value={form.location}
                      onChange={handleChange}
                      minLength="2"
                      maxLength="200"
                      placeholder="e.g. Whitefield, Bengaluru"
                      required
                    />
                  </label>
                </div>
              </div>

              <div className="form-section form-section--impact">
                <div className="form-section__title">
                  <span className="section-badge section-badge--lime">
                    <TrendingUp size={15} />
                  </span>
                  <span>Impact & Progress</span>
                  <span className="form-section__preview-pill">
                    Live: {formatPercent(previewPct)} ({formatNumber(previewAchieved)} /{' '}
                    {formatNumber(previewTarget)})
                  </span>
                </div>

                <div className="form-grid form-grid--3">
                  <label className="form-field">
                    <span>Unit *</span>
                    <input
                      name="unit"
                      value={form.unit}
                      onChange={handleChange}
                      minLength="1"
                      maxLength="50"
                      placeholder="trees, kg, species..."
                      required
                    />
                  </label>

                  <label className="form-field">
                    <span>Target Value *</span>
                    <input
                      type="number"
                      name="target_value"
                      min="1"
                      step="1"
                      value={form.target_value}
                      onChange={handleChange}
                      required
                    />
                  </label>

                  <label className="form-field">
                    <span>Achieved Value *</span>
                    <input
                      type="number"
                      name="achieved_value"
                      min="0"
                      step="1"
                      value={form.achieved_value}
                      onChange={handleChange}
                      required
                    />
                  </label>
                </div>

                <div className="modal-progress-bar">
                  <div
                    className="modal-progress-bar__fill"
                    style={{
                      width: `${previewPct}%`,
                      background: getProgressBarStyle(previewPct).background,
                    }}
                  />
                </div>
              </div>

              <div className="form-section form-section--schedule">
                <div className="form-section__title">
                  <span className="section-badge section-badge--gold">
                    <Calendar size={15} />
                  </span>
                  <span>Schedule, Budget & Ownership</span>
                </div>

                <div className="form-grid">
                  <label className="form-field">
                    <span>Start Date *</span>
                    <input
                      type="date"
                      name="start_date"
                      value={form.start_date}
                      onChange={handleChange}
                      required
                    />
                  </label>

                  <label className="form-field">
                    <span>End Date *</span>
                    <input
                      type="date"
                      name="end_date"
                      value={form.end_date}
                      onChange={handleChange}
                      required
                    />
                  </label>

                  <label className="form-field">
                    <span>Budget (₹) *</span>
                    <input
                      type="number"
                      name="budget"
                      min="0"
                      step="any"
                      value={form.budget}
                      onChange={handleChange}
                      required
                    />
                  </label>

                  <label className="form-field">
                    <span>Status *</span>
                    <select
                      name="status"
                      value={form.status}
                      onChange={handleChange}
                      required
                    >
                      <option value="planned">Planned</option>
                      <option value="ongoing">Ongoing</option>
                      <option value="completed">Completed</option>
                      <option value="on_hold">On Hold</option>
                    </select>
                  </label>

                  <label className="form-field form-field--wide">
                    <span>Assigned Manager ID</span>
                    <input
                      type="number"
                      name="assigned_to"
                      value={form.assigned_to}
                      onChange={handleChange}
                      placeholder={
                        isManager
                          ? 'Automatically assigned to you'
                          : 'Enter Project Manager User ID (e.g. 4)'
                      }
                      min="1"
                      disabled={isManager}
                    />
                  </label>
                </div>
              </div>

              <div className="form-section form-section--notes">
                <div className="form-section__title">
                  <span className="section-badge section-badge--forest">
                    <Pencil size={15} />
                  </span>
                  <span>Description & Progress Remarks</span>
                </div>

                <div className="form-grid">
                  <label className="form-field form-field--wide">
                    <span>Description</span>
                    <textarea
                      name="description"
                      value={form.description}
                      onChange={handleChange}
                      rows="2"
                      maxLength="5000"
                      placeholder="Describe the restoration objective and impact..."
                    />
                  </label>

                  {editingId && (
                    <label className="form-field form-field--wide">
                      <span>Progress Remark (optional — logged in timeline)</span>
                      <input
                        type="text"
                        name="remarks"
                        value={form.remarks}
                        onChange={handleChange}
                        placeholder="e.g. Field verification completed"
                      />
                    </label>
                  )}
                </div>
              </div>

              {formError && (
                <div className="modal-inline-error" role="alert">
                  <AlertTriangle size={16} />
                  <span>{formError}</span>
                </div>
              )}

              <div className="modal-footer-bar">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => {
                    setShowForm(false);
                    setEditingId(null);
                    setForm({ ...emptyForm });
                    setFormError('');
                  }}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button type="submit" className="save-btn" disabled={saving}>
                  {saving
                    ? 'Saving changes...'
                    : editingId
                    ? 'Save Project Changes'
                    : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Projects;
