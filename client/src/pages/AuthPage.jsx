import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Terminal, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { errMessage } from '../api/http';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (isRegister) await register(form);
      else await login({ email: form.email, password: form.password });
      navigate(location.state?.from?.pathname || '/', { replace: true });
    } catch (err) {
      setError(errMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="rounded-xl bg-emerald-500 p-3 text-slate-950 shadow-lg shadow-emerald-500/20"><Terminal className="h-6 w-6" /></div>
          <h1 className="bg-gradient-to-r from-emerald-500 to-teal-500 bg-clip-text text-3xl font-bold tracking-tight text-transparent">ClipSync</h1>
          <p className="muted flex items-center gap-1 text-sm"><Sparkles className="h-3.5 w-3.5 text-emerald-500" /> Your clipboard, on every device</p>
        </div>

        <form onSubmit={submit} className="card space-y-4 p-6 shadow-xl">
          <h2 className="text-lg font-semibold">{isRegister ? 'Create your account' : 'Welcome back'}</h2>
          {isRegister && <input className="input" placeholder="Full name" autoComplete="name" required maxLength={80} value={form.name} onChange={set('name')} />}
          <input className="input" type="email" placeholder="Email" autoComplete="email" required value={form.email} onChange={set('email')} />
          <input className="input" type="password" placeholder={isRegister ? 'Password (min 8 characters)' : 'Password'} autoComplete={isRegister ? 'new-password' : 'current-password'} required minLength={isRegister ? 8 : 1} value={form.password} onChange={set('password')} />
          {error && <p className="text-xs text-rose-500 dark:text-rose-400" role="alert">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? 'Please wait…' : isRegister ? 'Create Account' : 'Sign In'}</button>
          <p className="muted text-center text-xs">
            {isRegister ? 'Already have an account? ' : 'New to ClipSync? '}
            <Link to={isRegister ? '/login' : '/register'} className="font-semibold text-emerald-600 hover:underline dark:text-emerald-400">{isRegister ? 'Sign in' : 'Create one'}</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
