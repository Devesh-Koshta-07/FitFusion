import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { GradientMesh } from '../components/GradientMesh';
import GoogleAuthButton from '../components/GoogleAuthButton';
import { Dumbbell, Eye, EyeOff, ArrowRight, AlertCircle, Check } from 'lucide-react';

function sanitizeAuthErrorMessage(message: string) {
  if (/ssl|tls|fetch failed|network|socket|econnreset|alert internal error/i.test(message)) {
    return 'Google sign-up is temporarily unavailable. Please try again in a few minutes or use email registration.';
  }

  return message;
}

function getPasswordStrength(password: string): { score: number; label: string; color: string } {
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 1) return { score, label: 'Weak', color: '#ff4444' };
  if (score <= 2) return { score, label: 'Fair', color: '#FFB74D' };
  if (score <= 3) return { score, label: 'Good', color: '#66BB6A' };
  return { score, label: 'Strong', color: '#CCFF00' };
}

function getAuthErrorMessage(error: unknown, fallback: string) {
  if (typeof error === 'object' && error !== null) {
    const axiosError = error as {
      message?: string;
      response?: {
        data?: {
          error?: {
            message?: string;
          };
        };
      };
    };

    if (axiosError.message === 'Network Error') {
      return 'Cannot reach the server. Start the app with npm run dev so both port 3001 and port 5000 are running.';
    }

    return sanitizeAuthErrorMessage(
      axiosError.response?.data?.error?.message || axiosError.message || fallback,
    );
  }

  return fallback;
}

function normalizeRedirectPath(path: string) {
  return path.startsWith('/') ? path : '/dashboard';
}

function resolvePostAuthRedirect(
  requestedPath: string,
  result: { user: { role: string }; hasActiveMembership: boolean },
) {
  const normalizedPath = normalizeRedirectPath(requestedPath);

  if (result.user.role === 'admin') {
    return '/admin';
  }

  if (!result.hasActiveMembership && normalizedPath.startsWith('/dashboard')) {
    if (normalizedPath.startsWith('/dashboard/membership')) {
      return normalizedPath;
    }

    return `/dashboard/membership?redirect=${encodeURIComponent(normalizedPath)}`;
  }

  return normalizedPath;
}

export default function Register() {
  const [, setLocation] = useLocation();
  const { register, loginWithGoogle } = useAuth();
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [redirectPath, setRedirectPath] = useState('/dashboard');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const authError = params.get('authError');
    const redirect = params.get('redirect');

    if (redirect) {
      setRedirectPath(redirect);
    }

    if (!authError) {
      return;
    }

    setError(sanitizeAuthErrorMessage(authError));
    params.delete('authError');
    const nextSearch = params.toString();
    window.history.replaceState({}, '', `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}`);
  }, []);

  const passwordStrength = getPasswordStrength(form.password);

  const updateField = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setIsLoading(true);
    try {
      const result = await register(form);
      setLocation(resolvePostAuthRedirect(redirectPath, result));
    } catch (error) {
      setError(getAuthErrorMessage(error, 'Registration failed. Please try again.'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setError('');
    setIsGoogleLoading(true);

    try {
      const result = await loginWithGoogle('/register');
      setLocation(resolvePostAuthRedirect(redirectPath, result));
    } catch (error) {
      setError(getAuthErrorMessage(error, 'Google sign-up failed. Please try again.'));
      setIsGoogleLoading(false);
    }
  };

  const loginHref =
    redirectPath === '/dashboard' ? '/login' : `/login?redirect=${encodeURIComponent(redirectPath)}`;

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 relative items-center justify-center overflow-hidden">
        <GradientMesh variant="auth" />
        <div className="relative z-10 px-16">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            <Link href="/" className="flex items-center gap-2 mb-8 group">
              <Dumbbell className="w-8 h-8 text-[#CCFF00]" />
              <span className="text-2xl font-bold font-[Space_Grotesk]">
                <span className="text-white">Fi</span>
                <span className="text-[#CCFF00]">Tusion</span>
              </span>
            </Link>
            <h2 className="text-4xl font-bold text-white font-[Space_Grotesk] leading-tight mb-4">
              Begin your<br />
              <span className="gradient-text">transformation.</span>
            </h2>
            <p className="text-white/40 text-lg max-w-sm mb-10">
              Join thousands of members who are already crushing their fitness
              goals with AI-powered training and nutrition.
            </p>

            <div className="space-y-4">
              {[
                'AI-generated workout & meal plans',
                'Real-time form coaching',
                'Progress tracking with photo timeline',
                '7-day free trial, no credit card',
              ].map((benefit, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 + i * 0.1 }}
                  className="flex items-center gap-3"
                >
                  <div className="w-6 h-6 rounded-full bg-[#CCFF00]/10 border border-[#CCFF00]/20 flex items-center justify-center">
                    <Check className="w-3 h-3 text-[#CCFF00]" />
                  </div>
                  <span className="text-sm text-white/50">{benefit}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>

      <div className="w-full lg:w-1/2 flex items-center justify-center px-6 py-12 relative">
        <GradientMesh variant="subtle" className="lg:hidden" />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="w-full max-w-md relative z-10"
        >
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <Dumbbell className="w-7 h-7 text-[#CCFF00]" />
            <span className="text-xl font-bold font-[Space_Grotesk]">
              <span className="text-white">Fi</span>
              <span className="text-[#CCFF00]">Tusion</span>
            </span>
          </div>

          <h1 className="text-2xl font-bold text-white font-[Space_Grotesk] mb-2">
            Create your account
          </h1>
          <p className="text-white/40 text-sm mb-8">
            Already have an account?{' '}
            <Link href={loginHref} className="text-[#CCFF00] hover:underline font-semibold">
              Sign in
            </Link>
          </p>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm mb-6"
            >
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-white/40 font-medium mb-2 uppercase tracking-wider">
                  First Name
                </label>
                <input
                  type="text"
                  value={form.firstName}
                  onChange={(e) => updateField('firstName', e.target.value)}
                  required
                  placeholder="Arjun"
                  className="w-full glass-input px-4 py-3 text-sm text-white placeholder-white/20"
                />
              </div>
              <div>
                <label className="block text-xs text-white/40 font-medium mb-2 uppercase tracking-wider">
                  Last Name
                </label>
                <input
                  type="text"
                  value={form.lastName}
                  onChange={(e) => updateField('lastName', e.target.value)}
                  required
                  placeholder="Mehta"
                  className="w-full glass-input px-4 py-3 text-sm text-white placeholder-white/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-white/40 font-medium mb-2 uppercase tracking-wider">
                Email Address
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                required
                placeholder="arjun@example.com"
                className="w-full glass-input px-4 py-3 text-sm text-white placeholder-white/20"
              />
            </div>

            <div>
              <label className="block text-xs text-white/40 font-medium mb-2 uppercase tracking-wider">
                Phone Number
              </label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                required
                placeholder="+91 98765 43210"
                className="w-full glass-input px-4 py-3 text-sm text-white placeholder-white/20"
              />
            </div>

            <div>
              <label className="block text-xs text-white/40 font-medium mb-2 uppercase tracking-wider">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => updateField('password', e.target.value)}
                  required
                  placeholder="Min. 8 characters"
                  className="w-full glass-input px-4 py-3 text-sm text-white placeholder-white/20 pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {form.password && (
                <div className="mt-2">
                  <div className="flex gap-1 mb-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div
                        key={i}
                        className="h-1 flex-1 rounded-full transition-colors duration-300"
                        style={{
                          backgroundColor: i < passwordStrength.score
                            ? passwordStrength.color
                            : 'rgba(255,255,255,0.06)',
                        }}
                      />
                    ))}
                  </div>
                  <p className="text-xs" style={{ color: passwordStrength.color }}>
                    {passwordStrength.label}
                  </p>
                </div>
              )}
            </div>

            <label className="flex items-start gap-2 text-xs text-white/30 cursor-pointer">
              <input
                type="checkbox"
                required
                className="w-4 h-4 mt-0.5 rounded border-white/10 bg-white/5 text-[#CCFF00] focus:ring-[#CCFF00]/50"
              />
              <span>
                I agree to the{' '}
                <a href="#" className="text-[#CCFF00] hover:underline">Terms of Service</a>{' '}
                and{' '}
                <a href="#" className="text-[#CCFF00] hover:underline">Privacy Policy</a>
              </span>
            </label>

            <button
              type="submit"
              disabled={isLoading || isGoogleLoading}
              className="w-full btn-primary flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" />
              ) : (
                <>
                  Create Account
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </>
              )}
            </button>
          </form>

          <div className="flex items-center gap-4 my-8">
            <div className="flex-1 h-[1px] bg-white/[0.06]" />
            <span className="text-xs text-white/20 uppercase tracking-wider">or continue with</span>
            <div className="flex-1 h-[1px] bg-white/[0.06]" />
          </div>

          <GoogleAuthButton
            label="Sign up with Google"
            onClick={handleGoogleSignUp}
            isLoading={isGoogleLoading}
            disabled={isLoading}
          />
        </motion.div>
      </div>
    </div>
  );
}
