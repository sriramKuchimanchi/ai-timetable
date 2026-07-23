import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, User, Phone, Eye, EyeOff } from 'lucide-react';
import AuthLayout from './AuthLayout';
import { Input, Select } from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/ui/Toast';
import { validateRegisterForm } from '@/lib/validation';
import { getErrorMessage } from '@/lib/utils';
import { ROLE_LABELS, ROLES, ROLE_HOME } from '@/lib/constants';

export default function RegisterPage() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const { success, error } = useToast();
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '', role: 'student' });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validateRegisterForm(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    try {
      const res = await signUp({
        email: form.email,
        phone: form.phone,
        password: form.password,
        fullName: form.fullName,
        role: form.role,
      });
      const userRole = res?.role || res?.profile?.role || form.role;
      success('Account created and saved to database! Entering dashboard...');
      navigate(ROLE_HOME[userRole] || '/', { replace: true });
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Create your account" subtitle="Join AI Homework & Timetable Management to manage your academic life.">
      <div className="mb-5 p-3.5 bg-indigo-50/80 border border-indigo-200/80 rounded-xl text-xs text-indigo-900 space-y-1">
        <p className="font-bold text-indigo-950">Institution Account Creation Rules:</p>
        <p>• <strong>Admin</strong> sets credentials for Teachers & Parents.</p>
        <p>• <strong>Teachers</strong> set credentials for Students.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="relative">
          <User className="absolute left-3 top-[42px] h-4 w-4 text-slate-400 pointer-events-none" />
          <Input
            label="Full name"
            name="fullName"
            value={form.fullName}
            onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
            error={errors.fullName}
            placeholder="Jane Doe"
            className="pl-10"
          />
        </div>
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
          />
        </div>
        <div className="relative">
          <Phone className="absolute left-3 top-[42px] h-4 w-4 text-slate-400 pointer-events-none" />
          <Input
            label="Phone number (optional)"
            type="tel"
            name="phone"
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            error={errors.phone}
            placeholder="+1 555-0199"
            className="pl-10"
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
            placeholder="At least 6 characters"
            className="pl-10 pr-10"
          />
          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            className="absolute right-3 top-[42px] text-slate-400 hover:text-slate-600"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        <Select
          label="I am a"
          name="role"
          value={form.role}
          onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
          error={errors.role}
        >
          <option value={ROLES.STUDENT}>{ROLE_LABELS.student}</option>
          <option value={ROLES.TEACHER}>{ROLE_LABELS.teacher}</option>
          <option value={ROLES.PARENT}>{ROLE_LABELS.parent}</option>
          <option value={ROLES.SUPER_ADMIN}>{ROLE_LABELS.super_admin} (first setup only)</option>
        </Select>

        <Button type="submit" loading={loading} className="w-full" size="lg">
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-sky-600 hover:text-sky-700">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
