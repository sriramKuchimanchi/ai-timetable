import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Eye, EyeOff } from 'lucide-react';
import AuthLayout from './AuthLayout';
import { Input } from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { supabase } from '@/lib/supabaseClient';
import { validatePassword } from '@/lib/validation';
import { getErrorMessage } from '@/lib/utils';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const { success, error } = useToast();
  const [password, setPassword] = useState('');
  const [pwError, setPwError] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const err = validatePassword(password);
    setPwError(err);
    if (err) return;

    setLoading(true);
    try {
      const { error: err2 } = await supabase.auth.updateUser({ password });
      if (err2) throw err2;
      success('Password updated! Please sign in.');
      navigate('/login');
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Set a new password" subtitle="Choose a new password for your account.">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="relative">
          <Lock className="absolute left-3 top-[42px] h-4 w-4 text-slate-400 pointer-events-none" />
          <Input
            label="New password"
            type={showPassword ? 'text' : 'password'}
            name="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={pwError}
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
        <Button type="submit" loading={loading} className="w-full" size="lg">
          Update password
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        <Link to="/login" className="font-medium text-sky-600 hover:text-sky-700">
          Back to sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
