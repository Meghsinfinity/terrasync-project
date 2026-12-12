import { useState } from 'react';
import {
    LayoutDashboard,
    FolderKanban,
    Menu,
    X,
    Leaf
} from 'lucide-react';

import Auth from './components/Auth';
import Dashboard from './components/Dashboard';
import Projects from './components/Projects';
import './App.css';

function App() {
    const [user, setUser] = useState(() => {
        const savedUser = localStorage.getItem('user');
        const token = localStorage.getItem('token');

        if (savedUser && token) {
            try {
                return JSON.parse(savedUser);
            } catch {
                localStorage.removeItem('user');
                localStorage.removeItem('token');
            }
        }

        return null;
    });

    const [activePage, setActivePage] = useState('dashboard');
    const [menuOpen, setMenuOpen] = useState(false);

    const handleLogin = (loggedInUser) => {
        setUser(loggedInUser);
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
        setActivePage('dashboard');
    };

    if (!user) {
        return <Auth onLogin={handleLogin} />;
    }

    const navigation = [
        {
            id: 'dashboard',
            label: 'Overview',
            icon: <LayoutDashboard size={19} />
        },
        {
            id: 'projects',
            label: 'Projects',
            icon: <FolderKanban size={19} />
        }
    ];

    const pageTitle =
        activePage === 'dashboard' ? 'Overview' : 'Project Management';

    return (
        <div className="app-layout">
            <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
                <div className="brand">
                    <div className="brand-icon">
                        <Leaf size={30} />
                    </div>
                    <div>
                        <h2>TerraSync</h2>
                        <p>ENVIRONMENTAL MANAGEMENT</p>
                    </div>
                </div>

                <p className="nav-label">WORKSPACE</p>

                <nav className="sidebar-nav">
                    {navigation.map(item => (
                        <button
                            key={item.id}
                            className={`nav-item ${
                                activePage === item.id ? 'active' : ''
                            }`}
                            onClick={() => {
                                setActivePage(item.id);
                                setMenuOpen(false);
                            }}
                        >
                            {item.icon}
                            <span>{item.label}</span>
                        </button>
                    ))}
                </nav>

                <div className="sidebar-footer">
                    <Leaf size={15} />
                    <p>Building a greener tomorrow.</p>
                    <span>TerraSync © 2026</span>
                </div>
            </aside>

            <main className="main-area">
                <header className="topbar">
                    <button
                        className="mobile-menu"
                        onClick={() => setMenuOpen(!menuOpen)}
                    >
                        {menuOpen ? <X size={21} /> : <Menu size={21} />}
                    </button>

                    <div className="topbar-title">
                        {pageTitle}
                    </div>

                    <div className="topbar-user">
                        <div className="user-avatar">
                            {(user.name || user.email || 'U')
                                .charAt(0).toUpperCase()}
                        </div>

                        <div className="user-info">
                            <strong>{user.name || user.email}</strong>
                            <span>{user.role || 'User'}</span>
                        </div>

                        <button
                            className="logout-button"
                            onClick={handleLogout}
                        >
                            Logout
                        </button>
                    </div>
                </header>

                <section className="page-content">
                    {activePage === 'dashboard' ? (
                        <Dashboard />
                    ) : (
                        <Projects user={user} />
                    )}
                </section>
            </main>
        </div>
    );
}

export default App;