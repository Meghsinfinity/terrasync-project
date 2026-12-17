import { ArrowUpRight } from 'lucide-react';
import Badge from './Badge.jsx';

const VARIANT_CONFIG = {
  total: {
    key: 'total',
    filterStatus: 'all',
    defaultBadge: { text: 'all', tone: 'brand' },
    fallbackDesc: 'Full portfolio',
  },
  active: {
    key: 'active',
    filterStatus: 'ongoing',
    defaultBadge: { text: 'live', tone: 'warning' },
    fallbackDesc: 'In progress',
  },
  completed: {
    key: 'completed',
    filterStatus: 'completed',
    defaultBadge: { text: 'done', tone: 'success' },
    fallbackDesc: 'Goals met',
  },
  delayed: {
    key: 'delayed',
    filterStatus: 'delayed',
    defaultBadge: { text: 'late', tone: 'danger' },
    fallbackDesc: 'Needs review',
  },
};

const SIMPLE_HINTS = {
  'all sites': 'Full portfolio',
  'explore full site portfolio': 'Full portfolio',
  'full site portfolio': 'Full portfolio',
  'tracked ecological initiatives': 'Full portfolio',
  'currently restoring': 'In progress',
  'field teams in action': 'In progress',
  'teams in action': 'In progress',
  'ongoing habitat restoration': 'In progress',
  'milestones achieved': 'Goals met',
  'verified ecological targets': 'Goals met',
  'verified targets': 'Goals met',
  '100% recovery goals met': 'Goals met',
  'needs field review': 'Needs review',
  'priority intervention queue': 'Needs review',
  'priority review': 'Needs review',
  'behind schedule — review now': 'Needs review',
};

function resolveVariant(label = '', trend, variantKey) {
  if (variantKey && VARIANT_CONFIG[variantKey]) {
    return VARIANT_CONFIG[variantKey];
  }

  const lower = String(label).toLowerCase();

  if (lower.includes('total')) return VARIANT_CONFIG.total;
  if (lower.includes('active')) return VARIANT_CONFIG.active;
  if (lower.includes('complete')) return VARIANT_CONFIG.completed;

  if (lower.includes('delay') || trend?.tone === 'danger') {
    return VARIANT_CONFIG.delayed;
  }

  if (trend?.tone === 'warning') return VARIANT_CONFIG.active;

  return VARIANT_CONFIG.total;
}

function persistStatus(status) {
  if (typeof window === 'undefined') return;

  try {
    window.sessionStorage.setItem('terrasync:projectsStatus', status);
  } catch {
    // sessionStorage may be unavailable (private mode / blocked storage)
  }
}

export default function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  trend,
  onClick,
  onNavigate,
  variant: variantProp,
  filterStatus: filterStatusProp,
}) {
  const variant = resolveVariant(label, trend, variantProp);
  const normalizedHint = String(hint || '').trim().toLowerCase();

  const description =
    SIMPLE_HINTS[normalizedHint] || variant.fallbackDesc;

  const activeBadge = variant.defaultBadge;
  const statusToApply = filterStatusProp || variant.filterStatus;

  const handleCardClick = () => {
    // Persist the activity/status mapping so Projects picks it up on mount.
    persistStatus(statusToApply);

    if (typeof onClick === 'function') {
      onClick(statusToApply);
      return;
    }

    if (typeof onNavigate === 'function') {
      onNavigate('projects', { status: statusToApply });
      return;
    }

    window.dispatchEvent(
      new CustomEvent('terrasync:navigate', {
        detail: { page: 'projects', status: statusToApply },
      })
    );

    const navButtons = Array.from(
      document.querySelectorAll('.nav__link, .tabbar__item')
    );

    const projectsTab = navButtons.find((btn) =>
      btn.textContent?.trim().toLowerCase().includes('projects')
    );

    if (projectsTab) {
      projectsTab.click();
    }
  };

  return (
    <button
      type="button"
      onClick={handleCardClick}
      className={`card stat-card stat-card--${variant.key} stat-card--clickable`}
      title={`Open ${label} in Projects`}
    >
      <div className="stat-card__top">
        <span className="stat-card__label">{label}</span>

        {Icon && (
          <span className="stat-card__icon" aria-hidden="true">
            <Icon size={20} strokeWidth={2.2} />
          </span>
        )}
      </div>

      <div className="stat-card__value">{value}</div>

      <div className="stat-card__foot">
        <div className="stat-card__foot-main">
          {activeBadge && (
            <Badge tone={activeBadge.tone || 'success'}>
              {activeBadge.text}
            </Badge>
          )}

          {description && (
            <span className="stat-card__desc">{description}</span>
          )}
        </div>

        <span className="stat-card__arrow" aria-hidden="true">
          <ArrowUpRight size={15} strokeWidth={2.4} />
        </span>
      </div>
    </button>
  );
}