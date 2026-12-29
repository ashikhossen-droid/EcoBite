import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { LogIn, ShieldCheck, Sparkles, Store, UserCheck, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { ApiServiceError } from '../services/api';
import { isMockMode } from '../services/auth';
import { UserRole } from '../types';
import { translateRole } from '../utils/i18n';
import { getDashboardPathForRole } from '../utils/roles';

interface DemoAccount {
  labelEn: string;
  labelBn: string;
  email: string;
  role: UserRole;
  badgeEn: string;
  badgeBn: string;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    labelEn: 'Customer',
    labelBn: 'ক্রেতা',
    email: 'customer@ecobite.bd',
    role: 'CUSTOMER',
    badgeEn: 'CUSTOMER',
    badgeBn: 'ক্রেতা',
  },
  {
    labelEn: 'Restaurant (Verified)',
    labelBn: 'রেস্তোরাঁ (যাচাইকৃত)',
    email: 'restaurant@ecobite.bd',
    role: 'RESTAURANT',
    badgeEn: 'RESTAURANT',
    badgeBn: 'রেস্তোরাঁ',
  },
  {
    labelEn: 'Restaurant (Pending)',
    labelBn: 'রেস্তোরাঁ (অপেক্ষমাণ)',
    email: 'pending.restaurant@ecobite.bd',
    role: 'RESTAURANT',
    badgeEn: 'UNVERIFIED',
    badgeBn: 'অপেক্ষমাণ',
  },
  {
    labelEn: 'NGO (Verified)',
    labelBn: 'এনজিও (যাচাইকৃত)',
    email: 'ngo@ecobite.bd',
    role: 'NGO',
    badgeEn: 'NGO',
    badgeBn: 'এনজিও',
  },
  {
    labelEn: 'NGO (Pending)',
    labelBn: 'এনজিও (অপেক্ষমাণ)',
    email: 'pending.ngo@ecobite.bd',
    role: 'NGO',
    badgeEn: 'UNVERIFIED',
    badgeBn: 'অপেক্ষমাণ',
  },
  {
    labelEn: 'Admin',
    labelBn: 'অ্যাডমিন',
    email: 'admin@ecobite.bd',
    role: 'ADMIN',
    badgeEn: 'ADMIN',
    badgeBn: 'অ্যাডমিন',
  },
];

export default function LoginPage() {
  const { login } = useAuth();
  const { lang, isBn } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const mockEnabled = isMockMode();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const from = (location.state as { from?: string } | null)?.from;

  const performLogin = async (loginEmail: string, loginPassword: string) => {
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const loggedInUser = await login({ email: loginEmail, password: loginPassword });
      toast.success(
        isBn ? `স্বাগতম, ${loggedInUser.name}!` : `Welcome back, ${loggedInUser.name}!`
      );
      if (from && from !== '/login' && from !== '/register') {
        navigate(from, { replace: true });
      } else {
        navigate(getDashboardPathForRole(loggedInUser.role), { replace: true });
      }
    } catch (err) {
      const message =
        err instanceof ApiServiceError ? err.message : 'Unable to sign in. Please try again.';
      setErrorMsg(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMsg(
        isBn ? 'অনুগ্রহ করে ইমেইল ও পাসওয়ার্ড দিন।' : 'Please enter both email and password.'
      );
      return;
    }
    void performLogin(email, password);
  };

  return (
    <div className="mx-auto max-w-md space-y-6 px-4 py-10">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-dark-text">
            {isBn ? 'EcoBite-এ লগইন করুন' : 'Sign in to EcoBite'}
          </h1>
          <p className="text-sm text-dark-text/70">
            {isBn
              ? 'আপনার রিজার্ভেশন, রেস্তোরাঁ বা এনজিও ড্যাশবোর্ডে প্রবেশ করুন।'
              : 'Access your customer reservations, restaurant listings, or NGO dashboard.'}
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700"
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div>
            <label htmlFor="login-email" className="mb-1 block text-sm font-semibold text-dark-text">
              {isBn ? 'ইমেইল ঠিকানা' : 'Email Address'}
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
              }}
              placeholder="you@example.com"
              className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-dark-text"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1 block text-sm font-semibold text-dark-text"
            >
              {isBn ? 'পাসওয়ার্ড' : 'Password'}
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
              }}
              placeholder="••••••••"
              className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-dark-text"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-primary-green px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-green/90 disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>
              {isSubmitting
                ? isBn
                  ? 'লগইন হচ্ছে...'
                  : 'Signing in...'
                : isBn
                  ? 'লগইন করুন'
                  : 'Sign In'}
            </span>
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-dark-text/75">
          {isBn ? 'নতুন ব্যবহারকারী?' : 'New to EcoBite?'}{' '}
          <Link to="/register" className="font-semibold text-primary-green hover:underline">
            {isBn ? 'অ্যাকাউন্ট তৈরি করুন' : 'Create an account'}
          </Link>
        </p>
      </div>

      {mockEnabled && (
        <div className="rounded-2xl border border-fresh-green/30 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 text-sm font-bold text-primary-green">
            <Sparkles className="h-4 w-4 text-fresh-green" aria-hidden="true" />
            <span>{isBn ? 'ডেমো লগইন (মক মোড)' : 'Demo Login (Mock Mode)'}</span>
          </div>
          <p className="mt-1 text-xs text-dark-text/70">
            {isBn ? 'এক ক্লিকে লগইন করুন (পাসওয়ার্ড: ' : 'One-click sign-in with seeded accounts (password: '}
            <span className="font-mono">Password123</span>):
          </p>
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {DEMO_ACCOUNTS.map((acc) => {
              const Icon =
                acc.role === 'ADMIN'
                  ? ShieldCheck
                  : acc.role === 'RESTAURANT'
                    ? Store
                    : acc.role === 'CUSTOMER'
                      ? UserCheck
                      : Users;
              return (
                <button
                  key={acc.email}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword('Password123');
                    void performLogin(acc.email, 'Password123');
                  }}
                  className="flex min-h-[48px] items-center justify-between gap-3 rounded-lg border border-slate-200 bg-soft-bg px-3 py-2 text-left text-xs font-semibold text-dark-text transition hover:border-fresh-green hover:bg-fresh-green/10 disabled:opacity-50"
                >
                  <span className="flex min-w-0 flex-1 items-center gap-1.5">
                    <Icon className="h-3.5 w-3.5 shrink-0 text-primary-green" aria-hidden="true" />
                    <span className="break-words leading-snug">
                      {isBn ? acc.labelBn : acc.labelEn}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold text-primary-green">
                    {isBn ? acc.badgeBn : acc.badgeEn || translateRole(acc.role, lang)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
