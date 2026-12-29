import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { HeartHandshake, ShoppingBag, Store, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getDashboardPathForRole } from '../utils/roles';
import { ApiServiceError } from '../services/api';
import { Area, AREAS, UserRole } from '../types';
import { validateRegisterFields } from '../utils/validation';

type RegisterableRole = Exclude<UserRole, 'ADMIN'>;

const ROLE_OPTIONS: {
  value: RegisterableRole;
  title: string;
  desc: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    value: 'CUSTOMER',
    title: 'Customer',
    desc: 'Reserve surplus meals at dynamic discounts',
    Icon: ShoppingBag,
  },
  {
    value: 'RESTAURANT',
    title: 'Restaurant',
    desc: 'Sell closing-time surplus & donate leftovers',
    Icon: Store,
  },
  {
    value: 'NGO',
    title: 'NGO',
    desc: 'Accept & distribute free surplus donations',
    Icon: HeartHandshake,
  },
];

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const { register } = useAuth();
  const navigate = useNavigate();

  const paramRole = searchParams.get('role');
  const initialRole: RegisterableRole =
    paramRole === 'RESTAURANT' || paramRole === 'NGO' ? paramRole : 'CUSTOMER';

  const [role, setRole] = useState<RegisterableRole>(initialRole);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState<Area>(AREAS[0]);
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const errors = validateRegisterFields({
      name,
      email,
      phone,
      password,
      confirmPassword,
    });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setIsSubmitting(true);
    try {
      const created = await register({
        name,
        email,
        phone,
        password,
        role,
        area,
        address: address.trim() || undefined,
      });
      toast.success('Account created successfully!');
      navigate(getDashboardPathForRole(created.role), { replace: true });
    } catch (err) {
      if (err instanceof ApiServiceError) {
        setFormError(err.message);
        if (err.errors) {
          setFieldErrors((prev) => ({ ...prev, ...err.errors }));
        }
      } else {
        setFormError('Registration failed. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-dark-text">Create your EcoBite account</h1>
          <p className="text-sm text-dark-text/70">
            Choose your role and neighborhood to start rescuing surplus food.
          </p>
        </div>

        {formError && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700"
          >
            {formError}
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-5" noValidate>
          <div>
            <span className="mb-2 block text-sm font-semibold text-dark-text">Select Role</span>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {ROLE_OPTIONS.map(({ value, title, desc, Icon }) => {
                const selected = role === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      setRole(value);
                    }}
                    className={`flex flex-col gap-1 rounded-xl border p-3 text-left transition ${
                      selected
                        ? 'border-fresh-green bg-fresh-green/10 text-dark-text shadow-xs'
                        : 'border-slate-200 bg-white text-dark-text/75 hover:border-fresh-green/50'
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 ${selected ? 'text-primary-green' : 'text-dark-text/60'}`}
                      aria-hidden="true"
                    />
                    <span className="text-sm font-bold text-dark-text">{title}</span>
                    <span className="text-xs leading-snug">{desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-name" className="mb-1 block text-sm font-semibold text-dark-text">
                {role === 'CUSTOMER' ? 'Full Name' : `${role === 'RESTAURANT' ? 'Restaurant' : 'NGO'} Name`}
              </label>
              <input
                id="reg-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                }}
                placeholder="e.g. Tariq Ahmed"
                className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-dark-text"
              />
              {fieldErrors.name && (
                <p className="mt-1 text-xs font-medium text-red-700">{fieldErrors.name}</p>
              )}
            </div>

            <div>
              <label htmlFor="reg-phone" className="mb-1 block text-sm font-semibold text-dark-text">
                Phone Number (BD)
              </label>
              <input
                id="reg-phone"
                type="tel"
                inputMode="numeric"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                }}
                placeholder="01712345678"
                className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-dark-text"
              />
              {fieldErrors.phone && (
                <p className="mt-1 text-xs font-medium text-red-700">{fieldErrors.phone}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-email" className="mb-1 block text-sm font-semibold text-dark-text">
                Email Address
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                }}
                placeholder="you@example.com"
                className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-dark-text"
              />
              {fieldErrors.email && (
                <p className="mt-1 text-xs font-medium text-red-700">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="reg-area" className="mb-1 block text-sm font-semibold text-dark-text">
                Area
              </label>
              <select
                id="reg-area"
                value={area}
                onChange={(e) => {
                  setArea(e.target.value as Area);
                }}
                className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-dark-text"
              >
                {AREAS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {role !== 'CUSTOMER' && (
            <div>
              <label htmlFor="reg-address" className="mb-1 block text-sm font-semibold text-dark-text">
                Pickup Address
              </label>
              <input
                id="reg-address"
                type="text"
                value={address}
                onChange={(e) => {
                  setAddress(e.target.value);
                }}
                placeholder="Street, block, landmark"
                className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-dark-text"
              />
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="reg-password"
                className="mb-1 block text-sm font-semibold text-dark-text"
              >
                Password (8+ chars)
              </label>
              <input
                id="reg-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                }}
                className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-dark-text"
              />
              {fieldErrors.password && (
                <p className="mt-1 text-xs font-medium text-red-700">{fieldErrors.password}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="reg-confirm"
                className="mb-1 block text-sm font-semibold text-dark-text"
              >
                Confirm Password
              </label>
              <input
                id="reg-confirm"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                }}
                className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-dark-text"
              />
              {fieldErrors.confirmPassword && (
                <p className="mt-1 text-xs font-medium text-red-700">
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-primary-green px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-green/90 disabled:opacity-60"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>{isSubmitting ? 'Creating account...' : 'Create Account'}</span>
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-dark-text/75">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-primary-green hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
