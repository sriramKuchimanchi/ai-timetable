import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, UserCheck, ArrowRight } from 'lucide-react';
import AuthLayout from './AuthLayout';
import { Input } from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/ui/Toast';
import { validateLoginForm } from '@/lib/validation';
import { getErrorMessage } from '@/lib/utils';
import { ROLE_HOME } from '@/lib/constants';

export default function LoginPage() {
  const { signIn, isAuthenticated, profile, role } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { success, error } = useToast();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validateLoginForm(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    try {
      const res = await signIn(form.email, form.password);
      const userRole = res?.role || res?.profile?.role;
      const from = location.state?.from?.pathname;
      const isAuthPath = from && ['/login', '/register', '/forgot-password', '/reset-password'].includes(from);
      const targetPath = (from && !isAuthPath) ? from : (ROLE_HOME[userRole] || '/');

      success('Welcome back!');
      navigate(targetPath, { replace: true });
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Sign in to your account" subtitle="Welcome back! Please enter your details.">
      {isAuthenticated && profile && (
        <div className="mb-6 p-4 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 flex items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-2.5">
            <UserCheck className="h-5 w-5 text-sky-600 shrink-0" />
            <div>
              <p className="text-xs text-sky-700">Currently signed in as</p>
              <p className="text-sm font-semibold text-sky-900">{profile.full_name || profile.email} ({role})</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate(ROLE_HOME[role] || '/')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 transition-colors shrink-0"
          >
            Dashboard <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}


      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="relative">
          <Mail className="absolute left-3 top-[42px] h-4 w-4 text-slate-400 pointer-events-none" />
          <Input
            label="Email address"
            type="email"
            name="email"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            error={errors.email}
            placeholder="you@example.com"
            className="pl-10"
            autoComplete="email"
          />
        </div>
        <div className="relative">
          <Lock className="absolute left-3 top-[42px] h-4 w-4 text-slate-400 pointer-events-none" />
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            name="password"
            value={form.password}
            onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
            error={errors.password}
            placeholder="••••••••"
            className="pl-10 pr-10"
            autoComplete="current-password"
          />
          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            className="absolute right-3 top-[42px] text-slate-400 hover:text-slate-600"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>

        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" className="rounded border-slate-300 text-sky-600 focus:ring-sky-600" />
            Remember me
          </label>
          <Link to="/forgot-password" className="text-sm font-medium text-sky-600 hover:text-sky-700">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" loading={loading} className="w-full" size="lg">
          Sign in
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Don't have an account?{' '}
        <Link to="/register" className="font-medium text-sky-600 hover:text-sky-700">
          Register here
        </Link>
      </p>
    </AuthLayout>
  );
}
