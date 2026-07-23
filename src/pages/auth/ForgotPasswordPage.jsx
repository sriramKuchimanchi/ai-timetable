import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import AuthLayout from './AuthLayout';
import { Input } from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { supabase } from '@/lib/supabaseClient';
import { validateEmail } from '@/lib/validation';
import { getErrorMessage } from '@/lib/utils';

export default function ForgotPasswordPage() {
  const { success, error } = useToast();
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const err = validateEmail(email);
    setEmailError(err);
    if (err) return;

    setLoading(true);
    try {
      const { error: err2 } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (err2) throw err2;
      setSent(true);
      success('Password reset link sent to your email.');
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <AuthLayout title="Check your email" subtitle="We've sent a password reset link.">
        <div className="rounded-xl bg-emerald-50 ring-1 ring-emerald-200 p-6 text-center">
          <Mail className="h-10 w-10 text-emerald-600 mx-auto mb-3" />
          <p className="text-sm text-emerald-800">
            If an account exists for <strong>{email}</strong>, a reset link is on its way.
          </p>
        </div>
        <Link
          to="/login"
          className="mt-6 block text-center text-sm font-medium text-sky-600 hover:text-sky-700"
        >
          Back to sign in
        </Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Forgot password" subtitle="Enter your email to receive a reset link.">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="relative">
          <Mail className="absolute left-3 top-[42px] h-4 w-4 text-slate-400 pointer-events-none" />
          <Input
            label="Email address"
            type="email"
            name="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={emailError}
            placeholder="you@example.com"
            className="pl-10"
          />
        </div>
        <Button type="submit" loading={loading} className="w-full" size="lg">
          Send reset link
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        Remembered your password?{' '}
        <Link to="/login" className="font-medium text-sky-600 hover:text-sky-700">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
