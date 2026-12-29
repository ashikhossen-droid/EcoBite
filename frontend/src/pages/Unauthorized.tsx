import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getDashboardPathForRole } from '../utils/roles';

export default function UnauthorizedPage() {
  const { user } = useAuth();
  const { isBn } = useLanguage();
  const homeTarget = user ? getDashboardPathForRole(user.role) : '/login';

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-700">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-dark-text">
          {isBn ? 'প্রবেশাধিকার নেই' : 'Access Denied'}
        </h1>
        <p className="mt-2 text-sm text-dark-text/75">
          {isBn
            ? 'আপনার বর্তমান অ্যাকাউন্ট দিয়ে এই ড্যাশবোর্ডে প্রবেশের অনুমতি নেই।'
            : 'Your current role does not have permission to view this dashboard.'}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to={homeTarget}
            className="inline-flex min-h-[42px] items-center rounded-lg bg-primary-green px-5 py-2 text-sm font-semibold text-white transition hover:bg-primary-green/90"
          >
            {user
              ? isBn
                ? 'আমার ড্যাশবোর্ডে যান'
                : 'Go to My Dashboard'
              : isBn
                ? 'লগইন করুন'
                : 'Sign In'}
          </Link>
          <Link
            to="/"
            className="inline-flex min-h-[42px] items-center rounded-lg border border-slate-200 bg-white px-5 py-2 text-sm font-semibold text-dark-text transition hover:bg-soft-bg"
          >
            {isBn ? 'হোম' : 'Home'}
          </Link>
        </div>
      </div>
    </div>
  );
}
