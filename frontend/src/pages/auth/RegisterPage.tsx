import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, CheckCircle, XCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import type { UserRole } from '../../types';

interface PasswordStrength {
  hasLength: boolean;
  hasUpper: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
}

function checkStrength(pw: string): PasswordStrength {
  return {
    hasLength: pw.length >= 8,
    hasUpper: /[A-Z]/.test(pw),
    hasNumber: /[0-9]/.test(pw),
    hasSpecial: /[^A-Za-z0-9]/.test(pw),
  };
}

function strengthScore(s: PasswordStrength): number {
  return Object.values(s).filter(Boolean).length;
}

const strengthLabels = ['', 'WEAK', 'FAIR', 'GOOD', 'STRONG'];
const strengthColors = ['', 'bg-red-500', 'bg-orange-500', 'bg-yellow-400', 'bg-emerald-500'];

const roles: { value: UserRole; label: string; description: string }[] = [
  { value: 'analyst', label: 'Analyst', description: 'Configure data sources & generate insights' },
  { value: 'commander', label: 'Commander', description: 'Monitor live issues & direct operations' },
  { value: 'actioner', label: 'Actioner', description: 'Execute field actions & report outcomes' },
];

export default function RegisterPage() {
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    orgName: '',
    role: 'analyst' as UserRole,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const strength = checkStrength(form.password);
  const score = strengthScore(strength);

  const update = (field: string, value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((fe) => ({ ...fe, [field]: '' }));
    }
  };

  const validate = (): boolean => {
    const errors: Record<string, string> = {};
    if (!form.name.trim()) errors.name = 'Full name is required.';
    if (!form.email.trim()) errors.email = 'Email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errors.email = 'Enter a valid email address.';
    if (!form.password) errors.password = 'Password is required.';
    else if (score < 3) errors.password = 'Password must meet at least 3 criteria.';
    if (form.password !== form.confirmPassword) errors.confirmPassword = 'Passwords do not match.';
    if (!form.orgName.trim()) errors.orgName = 'Organisation name is required.';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!validate()) return;
    setLoading(true);
    try {
      await signUp({
        email: form.email,
        password: form.password,
        name: form.name,
        role: form.role,
        orgName: form.orgName,
      });
      navigate('/verify', { state: { email: form.email } });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Registration failed. Please try again.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const StrengthItem = ({ met, label }: { met: boolean; label: string }) => (
    <span className={`flex items-center gap-1 text-xs ${met ? 'text-emerald-400' : 'text-gray-600'}`}>
      {met ? <CheckCircle size={12} /> : <XCircle size={12} />}
      {label}
    </span>
  );

  return (
    <div className="min-h-screen bg-black flex items-center justify-center px-4 py-10">
      {/* Star field */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        {Array.from({ length: 60 }).map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full bg-white"
            style={{
              width: 1,
              height: 1,
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              opacity: Math.random() * 0.5 + 0.1,
            }}
          />
        ))}
      </div>

      <div className="relative w-full max-w-lg">
        {/* Header */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 border border-[#005288] flex items-center justify-center mb-3">
            <svg width="24" height="24" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <circle cx="16" cy="16" r="10" stroke="#4d9fcd" strokeWidth="1.5" />
              <circle cx="16" cy="16" r="4" fill="#005288" />
              <ellipse cx="16" cy="16" rx="16" ry="6" stroke="#005288" strokeWidth="1" opacity="0.5" />
            </svg>
          </div>
          <h1 className="text-xl font-bold tracking-[0.4em] text-white uppercase">Global-Eye</h1>
          <p className="text-[#005288] text-xs tracking-[0.3em] uppercase mt-1 font-medium">Create Account</p>
        </div>

        <div className="bg-[#0a0a0a] border border-[#222] p-8">
          {error && (
            <div className="bg-red-950 border border-red-800 text-red-300 text-sm px-4 py-3 mb-5">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
            <Input
              label="Full Name"
              type="text"
              value={form.name}
              onChange={(e) => update('name', e.target.value)}
              placeholder="Jane Smith"
              error={fieldErrors.name}
              autoComplete="name"
            />

            <Input
              label="Email Address"
              type="email"
              value={form.email}
              onChange={(e) => update('email', e.target.value)}
              placeholder="operator@org.com"
              error={fieldErrors.email}
              autoComplete="email"
            />

            <div>
              <div className="relative">
                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => update('password', e.target.value)}
                  placeholder="••••••••"
                  error={fieldErrors.password}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 bottom-3 text-gray-500 hover:text-white transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {form.password && (
                <div className="mt-2">
                  {/* Strength bar */}
                  <div className="flex gap-1 mb-2">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className={`h-1 flex-1 transition-all ${score >= i ? strengthColors[score] : 'bg-[#222]'}`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-xs font-bold tracking-widest ${score >= 3 ? 'text-emerald-400' : 'text-orange-400'}`}>
                      {strengthLabels[score]}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    <StrengthItem met={strength.hasLength} label="8+ characters" />
                    <StrengthItem met={strength.hasUpper} label="Uppercase" />
                    <StrengthItem met={strength.hasNumber} label="Number" />
                    <StrengthItem met={strength.hasSpecial} label="Special char" />
                  </div>
                </div>
              )}
            </div>

            <Input
              label="Confirm Password"
              type={showPassword ? 'text' : 'password'}
              value={form.confirmPassword}
              onChange={(e) => update('confirmPassword', e.target.value)}
              placeholder="••••••••"
              error={fieldErrors.confirmPassword}
              autoComplete="new-password"
            />

            <Input
              label="Organisation Name"
              type="text"
              value={form.orgName}
              onChange={(e) => update('orgName', e.target.value)}
              placeholder="Acme Surveillance Inc."
              error={fieldErrors.orgName}
              hint="Creates a new organisation workspace"
            />

            {/* Role selector */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold tracking-widest uppercase text-gray-400">Your Role</span>
              <div className="flex flex-col gap-2">
                {roles.map(({ value, label, description }) => (
                  <label
                    key={value}
                    className={[
                      'flex items-start gap-3 p-3 border cursor-pointer transition-all',
                      form.role === value
                        ? 'border-[#005288] bg-[#005288]/10'
                        : 'border-[#222] hover:border-[#444]',
                    ].join(' ')}
                  >
                    <input
                      type="radio"
                      name="role"
                      value={value}
                      checked={form.role === value}
                      onChange={() => setForm((f) => ({ ...f, role: value }))}
                      className="mt-0.5 accent-[#005288]"
                    />
                    <div>
                      <div className="text-white text-xs font-semibold tracking-widest uppercase">{label}</div>
                      <div className="text-gray-500 text-xs mt-0.5">{description}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <Button type="submit" loading={loading} className="w-full mt-1">
              Create Account
            </Button>
          </form>

          <p className="text-center text-gray-500 text-xs mt-6 tracking-wide">
            Already have an account?{' '}
            <Link to="/login" className="text-[#4d9fcd] hover:text-white transition-colors uppercase tracking-widest">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
