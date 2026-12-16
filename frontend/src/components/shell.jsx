import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import {
  Activity,
  BedDouble,
  Building2,
  CalendarDays,
  CircleCheck,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  Stethoscope,
  UsersRound,
} from 'lucide-react';
import { useSession, homeFor } from '../lib/session';
import { api } from '../lib/api';
import { Logo, Avatar } from './ui';

const navigation = [
  {
    label: 'Workspace',
    items: [
      ['Overview', '/', LayoutDashboard, ['Admin', 'Reception']],
      ['Patients', '/patients', UsersRound, ['Admin', 'Reception', 'Doctor']],
      ['Appointments', '/appointments', CalendarDays, ['Admin', 'Reception', 'Doctor']],
      ['Doctors', '/doctors', Stethoscope, ['Admin', 'Reception', 'Doctor']],
    ],
  },
  {
    label: 'Inpatient care',
    items: [
      ['Admissions', '/admissions', ClipboardList, ['Admin', 'Reception']],
      ['Bed management', '/beds', BedDouble, ['Admin', 'Reception']],
      ['Billing', '/billing', CreditCard, ['Admin', 'Reception', 'Billing']],
    ],
  },
];
export function Shell() {
  const { user, loading, setUser, notice, notify } = useSession();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);
  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);
  if (loading)
    return (
      <div className="boot">
        <Logo />
        <p>Opening workspace…</p>
      </div>
    );
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  const parent = navigation
    .flatMap((g) => g.items)
    .find(([, url]) =>
      url === '/' ? location.pathname === '/' : location.pathname.startsWith(url),
    );
  const billingDetail = user.role === 'Billing' && /^\/admissions\/[^/]+$/.test(location.pathname);
  if ((!parent || !parent[3].includes(user.role)) && !billingDetail)
    return <Navigate to={homeFor(user.role)} replace />;
  async function signOut() {
    try {
      await api('/auth/logout', 'POST');
      setUser(null);
    } catch (e) {
      notify(e.message);
    }
  }
  return (
    <div className="app-shell">
      {open && (
        <button
          className="nav-scrim"
          aria-label="Dismiss navigation"
          onClick={() => setOpen(false)}
        />
      )}
      <aside className={'sidebar ' + (open ? 'is-open' : '')}>
        <div className="sidebar-brand">
          <Link to={homeFor(user.role)}>
            <Logo />
          </Link>
          <button
            className="mobile-only icon-button"
            aria-label="Close navigation"
            onClick={() => setOpen(false)}
          >
            <PanelLeftClose size={20} />
          </button>
        </div>
        <nav aria-label="Main navigation">
          {navigation.map((g) => {
            const items = g.items.filter((i) => i[3].includes(user.role));
            return (
              items.length > 0 && (
                <div className="nav-group" key={g.label}>
                  <h2>{g.label}</h2>
                  {items.map(([label, url, Icon]) => (
                    <NavLink
                      end={url === '/'}
                      key={url}
                      to={url}
                      className={({ isActive }) => 'nav-link ' + (isActive ? 'active' : '')}
                    >
                      <Icon size={18} />
                      {label}
                    </NavLink>
                  ))}
                </div>
              )
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="facility">
            <span className="facility-icon">
              <Building2 size={19} />
            </span>
            <div>
              <strong>Meridian General</strong>
              <small>Demo hospital</small>
            </div>
          </div>
          <div className="account">
            <Avatar name={user.name} small />
            <div>
              <strong>{user.name}</strong>
              <small>{user.role}</small>
            </div>
            <button aria-label="Sign out" title="Sign out" onClick={signOut}>
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
      <main className="main">
        <div className="topbar">
          <button
            className="mobile-only icon-button"
            aria-label="Open navigation"
            onClick={() => setOpen(true)}
          >
            <Menu size={21} />
          </button>
          <div className="breadcrumbs">
            Workspace <span>/</span> <b>{billingDetail ? 'Billing' : parent?.[0]}</b>
          </div>
          <span className="workspace-label">
            <Activity size={14} /> Hospital operations
          </span>
        </div>
        <div className="content">
          <Outlet />
        </div>
      </main>
      {notice && (
        <div className="toast" role="status">
          <CircleCheck size={18} />
          {notice}
        </div>
      )}
    </div>
  );
}
