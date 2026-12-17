import {
  LayoutDashboard,
  FolderKanban,
  MapPin,
  FileCheck2,
  FileText,
  LogOut,
  Leaf,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'projects',  label: 'Projects',  icon: FolderKanban    },
  { id: 'maps',      label: 'Maps',      icon: MapPin          },
  { id: 'evidence',  label: 'Evidence',  icon: FileCheck2      },
  { id: 'reports',   label: 'Reports',   icon: FileText        },
];

export default function Navbar({ activePage, onNavigate, onLogout }) {
  return (
    <>
      <header className="nav">
        <div className="nav__nature-bg" aria-hidden="true" />
        <div className="nav__inner">
          <button
            className="nav__brand"
            onClick={() => onNavigate?.('dashboard')}
            aria-label="TerraSync home"
          >
            <span className="nav__logo">
              <Leaf size={22} strokeWidth={2.3} />
            </span>

            <span className="nav__brand-text">
              <span className="nav__name">
                Terra<span className="nav__name-accent">Sync</span>
              </span>
            </span>
          </button>

          <nav className="nav__links" aria-label="Primary">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                className={`nav__link ${activePage === id ? 'is-active' : ''}`}
                onClick={() => onNavigate?.(id)}
                aria-current={activePage === id ? 'page' : undefined}
              >
                <Icon className="nav__link-icon" size={19} strokeWidth={2.2} />
                <span className="nav__link-label">{label}</span>
              </button>
            ))}
          </nav>

          {onLogout && (
            <button
              className="nav__logout"
              onClick={onLogout}
              aria-label="Log out"
            >
              <LogOut size={18} strokeWidth={2.2} />
              <span>Logout</span>
            </button>
          )}
        </div>
      </header>

      <nav className="tabbar" aria-label="Primary mobile">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className={`tabbar__item ${activePage === id ? 'is-active' : ''}`}
            onClick={() => onNavigate?.(id)}
            aria-current={activePage === id ? 'page' : undefined}
          >
            <Icon size={20} strokeWidth={2} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </>
  );
}