import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/ui/Button';

const RESEND_COOLDOWN = 60;

export default function VerifyEmailPage() {
  const { confirmSignUp, resendCode, pendingEmail } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const email: string = (location.state as { email?: string } | null)?.email ?? pendingEmail ?? '';

  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const code = digits.join('');

  const handleDigitChange = (idx: number, val: string) => {
    const char = val.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[idx] = char;
    setDigits(next);
    if (char && idx < 5) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length > 0) {
      const next = pasted.split('').concat(Array(6).fill('')).slice(0, 6);
      setDigits(next);
      const focusIdx = Math.min(pasted.length, 5);
      inputRefs.current[focusIdx]?.focus();
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (code.length < 6) {
      setError('Enter the complete 6-digit verification code.');
      return;
    }
    if (!email) {
      setError('Email not found. Please go back and register again.');
      return;
    }
    setLoading(true);
    try {
      await confirmSignUp(email, code);
      setSuccess('Email verified! Redirecting to sign in...');
      setTimeout(() => navigate('/login'), 2000);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Invalid code. Please try again.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || !email) return;
    setError('');
    setResending(true);
    try {
      await resendCode(email);
      setSuccess('Verification code resent.');
      setCooldown(RESEND_COOLDOWN);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to resend code.';
      setError(message);
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 border border-[#005288] flex items-center justify-center mb-4">
            <Mail size={24} className="text-[#4d9fcd]" />
          </div>
          <h1 className="text-xl font-bold tracking-[0.4em] text-white uppercase">Verify Email</h1>
          <p className="text-[#005288] text-xs tracking-[0.3em] uppercase mt-1 font-medium">Mission Access</p>
        </div>

        <div className="bg-[#0a0a0a] border border-[#222] p-8">
          <p className="text-gray-400 text-sm mb-1">A verification code was sent to:</p>
          <p className="text-white text-sm font-medium mb-6 truncate">{email || 'your email address'}</p>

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

          <form onSubmit={handleVerify} className="flex flex-col gap-6">
            <div>
              <span className="text-xs font-semibold tracking-widest uppercase text-gray-400 block mb-3">
                Verification Code
              </span>
              <div className="flex gap-2" onPaste={handlePaste}>
                {digits.map((d, idx) => (
                  <input
                    key={idx}
                    ref={(el) => { inputRefs.current[idx] = el; }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={d}
                    onChange={(e) => handleDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(idx, e)}
                    className="flex-1 h-14 text-center text-white text-xl font-bold bg-[#111] border border-[#222] focus:border-[#005288] outline-none transition-all"
                    aria-label={`Digit ${idx + 1}`}
                  />
                ))}
              </div>
            </div>

            <Button type="submit" loading={loading} className="w-full">
              Verify
            </Button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={handleResend}
              disabled={cooldown > 0 || resending || !email}
              className="text-xs text-[#4d9fcd] hover:text-white transition-colors uppercase tracking-widest disabled:text-gray-600 disabled:cursor-not-allowed"
            >
              {cooldown > 0
                ? `Resend code in ${cooldown}s`
                : resending
                ? 'Resending...'
                : 'Resend Code'}
            </button>
          </div>

          <p className="text-center text-gray-500 text-xs mt-4 tracking-wide">
            <Link to="/login" className="text-gray-500 hover:text-white transition-colors uppercase tracking-widest">
              Back to Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
