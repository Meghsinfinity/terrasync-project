import Navbar from './Navbar.jsx';

const NATURE_BACKDROP =
  'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1920&q=85';

export default function Layout({
  activePage,
  onNavigate,
  onLogout,
  children,
}) {
  return (
    <div className="app-shell">
      <div className="app-nature-bg" aria-hidden="true">
        <div
          className="app-nature-static"
          style={{ backgroundImage: `url(${NATURE_BACKDROP})` }}
        />
        <div className="app-nature-veil" />
      </div>

      <Navbar
        activePage={activePage}
        onNavigate={onNavigate}
        onLogout={onLogout}
      />
      <main className="app-main">{children}</main>
    </div>
  );
}
