import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  ClipboardList,
  CreditCard,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { api, useData } from '../lib/api';
import { useSession, homeFor } from '../lib/session';
import { Logo } from '../components/ui';

const roles = [
  ['Admin', ShieldCheck],
  ['Reception', ClipboardList],
  ['Doctor', Stethoscope],
  ['Billing', CreditCard],
];
function WardIllustration() {
  return (
    <div className="ward-drawing" aria-hidden="true">
      <div className="plan-ring ring-one" />
      <div className="plan-ring ring-two" />
      <div className="plan-building">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <span key={i} className="plan-room">
            <i />
            <i />
          </span>
        ))}
      </div>
      <div className="plan-cross">+</div>
    </div>
  );
}
export function Login() {
  const { user, setUser, loading } = useSession();
  const options = useData('/auth/options');
  const navigate = useNavigate(),
    location = useLocation();
  const [busy, setBusy] = useState(''),
    [error, setError] = useState(''),
    [visible, setVisible] = useState(false);
  if (!loading && user) return <Navigate replace to={homeFor(user.role)} />;
  async function enter(path, body, label) {
    setBusy(label);
    setError('');
    try {
      const { user: staff } = await api('/auth/' + path, 'POST', body);
      setUser(staff);
      navigate(location.state?.from || homeFor(staff.role), { replace: true });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
    }
  }
  return (
    <main className="login-screen">
      <section className="login-art">
        <Logo />
        <div className="login-story">
          <div className="login-facility">
            <Building2 size={16} /> Meridian General Hospital
          </div>
          <h1>
            Hospital
            <br />
            workspace<span>.</span>
          </h1>
          <WardIllustration />
        </div>
        <span className="login-foot">
          <i />
          Hospital information management system
        </span>
      </section>
      <section className="login-form-side">
        <div className="login-form">
          <div className="login-symbol">
            <LockKeyhole size={24} />
          </div>
          <h2>Staff sign in</h2>
          <p>Use your hospital account to open your workspace.</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const data = Object.fromEntries(new FormData(e.currentTarget));
              enter('login', data, 'Sign in');
            }}
          >
            <label className="field">
              <span>Email address</span>
              <input
                type="email"
                name="email"
                autoComplete="username"
                placeholder="name@hospital.org"
                required
              />
            </label>
            <label className="field">
              <span>Password</span>
              <div className="password-input">
                <input
                  type={visible ? 'text' : 'password'}
                  name="password"
                  autoComplete="current-password"
                  required
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  aria-label={visible ? 'Hide password' : 'Show password'}
                  onClick={() => setVisible(!visible)}
                >
                  {visible ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </label>
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            <button className="btn btn-primary login-submit" disabled={!!busy}>
              {busy === 'Sign in' ? 'Signing in…' : 'Sign in'}
              <ArrowRight size={17} />
            </button>
          </form>
          {options.data?.demoAccess && (
            <div className="reviewer">
              <h3>Reviewer access</h3>
              <p>Choose a role to explore the fictional hospital.</p>
              <div className="role-grid">
                {roles.map(([role, Icon]) => (
                  <button
                    key={role}
                    disabled={!!busy}
                    onClick={() => enter('demo', { role }, role)}
                  >
                    <Icon size={16} />
                    {busy === role ? 'Opening…' : role}
                    <ArrowRight size={14} />
                  </button>
                ))}
              </div>
            </div>
          )}
          {options.error && (
            <p className="error" role="alert">
              {options.error} <button onClick={options.reload}>Retry</button>
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
