import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';

type Step = 'request' | 'reset';

export default function ForgotPasswordPage() {
  const { forgotPassword, confirmForgotPassword } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState<Step>('request');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email) {
      setError('Email address is required.');
      return;
    }
    setLoading(true);
    try {
      await forgotPassword(email);
      setStep('reset');
      setSuccess('Reset code sent. Check your email.');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to send reset code.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!code || !newPassword) {
      setError('Code and new password are required.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setLoading(true);
    try {
      await confirmForgotPassword(email, code, newPassword);
      setSuccess('Password reset successful. Redirecting to sign in...');
      setTimeout(() => navigate('/login'), 2000);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to reset password. Check your code and try again.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 border border-[#005288] flex items-center justify-center mb-4">
            <KeyRound size={24} className="text-[#4d9fcd]" />
          </div>
          <h1 className="text-xl font-bold tracking-[0.4em] text-white uppercase">
            {step === 'request' ? 'Reset Access' : 'New Password'}
          </h1>
          <p className="text-[#005288] text-xs tracking-[0.3em] uppercase mt-1 font-medium">Account Recovery</p>
        </div>

        <div className="bg-[#0a0a0a] border border-[#222] p-8">
          {/* Step indicator */}
          <div className="flex items-center gap-2 mb-6">
            <div className={`w-6 h-6 flex items-center justify-center text-xs font-bold ${step === 'request' ? 'bg-[#005288] text-white' : 'bg-emerald-700 text-white'}`}>1</div>
            <span className={`text-xs tracking-widest uppercase ${step === 'request' ? 'text-white' : 'text-gray-500'}`}>Enter Email</span>
            <div className="flex-1 h-px bg-[#222]" />
            <div className={`w-6 h-6 flex items-center justify-center text-xs font-bold ${step === 'reset' ? 'bg-[#005288] text-white' : 'bg-[#222] text-gray-600'}`}>2</div>
            <span className={`text-xs tracking-widest uppercase ${step === 'reset' ? 'text-white' : 'text-gray-500'}`}>New Password</span>
          </div>

          {error && (
            <div className="bg-red-950 border border-red-800 text-red-300 text-sm px-4 py-3 mb-5">
              {error}
            </div>
          )}
          {success && (
            <div className="bg-emerald-950 border border-emerald-800 text-emerald-300 text-sm px-4 py-3 mb-5">
              {success}
            </div>
          )}

          {step === 'request' ? (
            <form onSubmit={handleRequestCode} className="flex flex-col gap-5">
              <p className="text-gray-400 text-sm">
                Enter your registered email address. We'll send a reset code.
              </p>
              <Input
                label="Email Address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="operator@org.com"
                autoComplete="email"
                required
              />
              <Button type="submit" loading={loading} className="w-full">
                Send Reset Code
              </Button>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} className="flex flex-col gap-5">
              <p className="text-gray-400 text-sm">
                Enter the 6-digit code sent to <strong className="text-white">{email}</strong> and choose a new password.
              </p>
              <Input
                label="Reset Code"
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                inputMode="numeric"
                maxLength={6}
                required
              />
              <Input
                label="New Password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="new-password"
                required
                hint="Minimum 8 characters with uppercase and number"
              />
              <Input
                label="Confirm New Password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="new-password"
                required
              />
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => { setStep('request'); setError(''); setSuccess(''); }}
                  className="flex-1"
                >
                  Back
                </Button>
                <Button type="submit" loading={loading} className="flex-1">
                  Reset Password
                </Button>
              </div>
            </form>
          )}

          <p className="text-center text-gray-500 text-xs mt-6 tracking-wide">
            <Link to="/login" className="text-gray-500 hover:text-white transition-colors uppercase tracking-widest">
              Back to Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
