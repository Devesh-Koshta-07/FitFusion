import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { GradientMesh } from '../components/GradientMesh';
import GoogleAuthButton from '../components/GoogleAuthButton';
import { Dumbbell, Eye, EyeOff, ArrowRight, AlertCircle } from 'lucide-react';

function sanitizeAuthErrorMessage(message: string) {
  if (/ssl|tls|fetch failed|network|socket|econnreset|alert internal error/i.test(message)) {
    return 'Google sign-in is temporarily unavailable. Please try email/password or retry in a few minutes.';
  }

  return message;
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

    const message = axiosError.response?.data?.error?.message || axiosError.message || fallback;
    return sanitizeAuthErrorMessage(message);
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

export default function Login() {
  const [, setLocation] = useLocation();
  const { login, loginWithGoogle } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const result = await login(email, password);
      setLocation(resolvePostAuthRedirect(redirectPath, result));
    } catch (error) {
      setError(getAuthErrorMessage(error, 'Login failed. Please try again.'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setIsGoogleLoading(true);

    try {
      const result = await loginWithGoogle('/login');
      setLocation(resolvePostAuthRedirect(redirectPath, result));
    } catch (error) {
      setError(getAuthErrorMessage(error, 'Google sign-in failed. Please try again.'));
      setIsGoogleLoading(false);
    }
  };

  const registerHref =
    redirectPath === '/dashboard' ? '/register' : `/register?redirect=${encodeURIComponent(redirectPath)}`;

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
              Welcome back,<br />
              <span className="gradient-text">champion.</span>
            </h2>
            <p className="text-white/40 text-lg max-w-sm">
              Your personalized fitness dashboard, AI-powered workouts, and
              nutrition plans are waiting for you.
            </p>

            <div className="mt-12 grid grid-cols-2 gap-4">
              {[
                { value: '93%', label: 'Goal hit rate' },
                { value: '4.2M', label: 'Workouts logged' },
              ].map((stat, i) => (
                <div key={i} className="glass-card p-4">
                  <p className="text-2xl font-bold text-[#CCFF00] font-[Space_Grotesk]">{stat.value}</p>
                  <p className="text-xs text-white/30 mt-1">{stat.label}</p>
                </div>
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
            Sign in to your account
          </h1>
          <p className="text-white/40 text-sm mb-8">
            Don't have an account?{' '}
            <Link href={registerHref} className="text-[#CCFF00] hover:underline font-semibold">
              Create one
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

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs text-white/40 font-medium mb-2 uppercase tracking-wider">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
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
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="********"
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
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-white/40 cursor-pointer">
                <input
                  type="checkbox"
                  className="w-4 h-4 rounded border-white/10 bg-white/5 text-[#CCFF00] focus:ring-[#CCFF00]/50"
                />
                Remember me
              </label>
              <a href="#" className="text-white/40 hover:text-[#CCFF00] transition-colors">
                Forgot password?
              </a>
            </div>

            <button
              type="submit"
              disabled={isLoading || isGoogleLoading}
              className="w-full btn-primary flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" />
              ) : (
                <>
                  Sign In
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
            label="Continue with Google"
            onClick={handleGoogleSignIn}
            isLoading={isGoogleLoading}
            disabled={isLoading}
          />
        </motion.div>
      </div>
    </div>
  );
}
