import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Clock,
  FileCheck2,
  HeartHandshake,
  Lock,
  ShieldCheck,
  Store,
  TrendingDown,
  UserCheck,
} from 'lucide-react';
import { ErrorState } from '../components/ErrorState';
import { useLanguage } from '../context/LanguageContext';
import { useAsync } from '../hooks/useAsync';
import { getPublicStats } from '../services/foods';
import { formatBDT } from '../utils/format';

const PRICING_SCHEDULE = [
  {
    windowEn: 'More than 4 hours left',
    windowBn: 'বন্ধের 4 ঘণ্টার বেশি বাকি থাকলে',
    discount: '0%',
  },
  {
    windowEn: 'Over 2h, up to 4h left',
    windowBn: '2 থেকে 4 ঘণ্টা বাকি থাকলে',
    discount: '20%',
  },
  {
    windowEn: 'Over 1h, up to 2h left',
    windowBn: '1 থেকে 2 ঘণ্টা বাকি থাকলে',
    discount: '35%',
  },
  {
    windowEn: 'Over 30m, up to 1h left',
    windowBn: '30 মিনিট থেকে 1 ঘণ্টা বাকি থাকলে',
    discount: '50%',
  },
  {
    windowEn: 'Up to 30 minutes left',
    windowBn: '30 মিনিট বা কম বাকি থাকলে',
    discount: '60%',
  },
];

const TRUST_PILLARS = [
  {
    icon: BadgeCheck,
    titleBn: 'Admin যাচাইকৃত দোকান ও NGO',
    titleEn: 'Admin-Verified Shops & NGOs',
    descBn: 'প্রতিটি রেস্তোরাঁ ও এনজিও আবেদন অ্যাডমিন যাচাই করে অনুমোদন না দেওয়া পর্যন্ত কোনো খাবার বা অনুদান লাইভ হয় না।',
    descEn: 'Every restaurant and charity application is manually reviewed and approved before going live.',
  },
  {
    icon: Clock,
    titleBn: 'বাধ্যতামূলক খাদ্য নিরাপত্তা সময়',
    titleEn: 'Strict Food Safety Timestamps',
    descBn: 'প্রতিটি খাবারে তৈরির সময় ও খাওয়ার নিরাপদ শেষ সময় বাধ্যতামূলক; সময় পেরোলে সার্ভার অটো বিক্রি ও অনুদান বন্ধ করে।',
    descEn: 'Every listing enforces preparation and safe-until timestamps on the server—expired items close automatically.',
  },
  {
    icon: ShieldCheck,
    titleBn: '৳0 অগ্রিম পেমেন্ট — দোকানে নগদ',
    titleEn: '৳0 Prepayment — Cash at Pickup',
    descBn: 'অনলাইনে কোনো টাকা দিতে হয় না। 6 অক্ষরের এনক্রিপ্টেড পিকআপ কোড দেখিয়ে খাবার হাতে পেয়ে তবেই নগদ পরিশোধ।',
    descEn: 'Zero online payment risk. Show your encrypted 6-character pickup code and pay cash only when collecting.',
  },
  {
    icon: UserCheck,
    titleBn: 'ফেক বায়ার প্রতিরোধ ও ট্রাস্ট সিস্টেম',
    titleEn: 'Anti-Fake-Buyer Trust System',
    descBn: 'ইমেইল OTP যাচাই ও 30 দিনের স্ট্রাইক পয়েন্ট সিস্টেমের কারণে অসাধু ক্রেতা খাবার আটকে রাখতে পারে না।',
    descEn: 'Email OTP verification and 30-day strike limits protect kitchens from fake bookings and no-shows.',
  },
];

const ONBOARDING_DATA = {
  restaurant: {
    badgeBn: 'রেস্তোরাঁ ও বেকারি পার্টনার',
    badgeEn: 'For Restaurants & Bakeries',
    titleBn: 'দিন শেষের অবিক্রীত খাবার নষ্ট না করে নগদ আয়ে রূপান্তর করুন',
    titleEn: 'Turn Closing-Time Surplus into Direct Cash Revenue',
    requirementsBn: 'প্রয়োজন: দোকানের নাম, ঠিকানা, ঢাকার থানা, ও যাচাইকৃত ইমেইল/ফোন। জয়েনিং বা মাসিক ফি ৳0।',
    requirementsEn: 'Requires: Kitchen name, address, Dhaka thana, and verified email/phone. ৳0 joining or monthly fee.',
    ctaBn: 'রেস্তোরাঁ হিসেবে নিবন্ধন করুন',
    ctaEn: 'Register Your Kitchen',
    ctaTo: '/register?role=RESTAURANT',
    steps: [
      {
        num: '01',
        titleBn: 'রেজিস্ট্রেশন ও ইমেইল OTP যাচাই',
        titleEn: 'Register & Verify Email OTP',
        descBn: 'পার্টনার ফর্মে দোকানের ঠিকানা ও থানা দিয়ে অ্যাকাউন্ট খুলুন এবং 6 ডিজিটের ইমেইল কোড ভেরিফাই করুন।',
        descEn: 'Submit your kitchen details and Dhaka thana, then verify your account with a 6-digit email OTP.',
      },
      {
        num: '02',
        titleBn: 'Admin অনুমোদন ও প্রোফাইল চালু',
        titleEn: 'Admin Approval & Go Live',
        descBn: 'আমাদের অ্যাডমিন টিম আপনার দোকানের তথ্য যাচাই করে অনুমোদন দিলেই আপনি মার্কেটপ্লেসে খাবার যোগ করতে পারবেন।',
        descEn: 'Once approved by EcoBite admins, your kitchen appears publicly to customers in your neighborhood.',
      },
      {
        num: '03',
        titleBn: 'তালিকা দিন, পিকআপ কোড যাচাই ও নগদ নিন',
        titleEn: 'List, Verify Code & Collect Cash',
        descBn: 'তৈরির সময়, নিরাপদ সময় ও সর্বনিম্ন দাম ঠিক করুন। সময় অনুযায়ী দাম কমবে; পিকআপ কোড মিলিয়ে নগদ বুঝে নিন।',
        descEn: 'Set safe-until time and floor price. Dynamic tiers run automatically; confirm 6-char codes at pickup.',
      },
    ],
  },
  ngo: {
    badgeBn: 'যাচাইকৃত এনজিও ও চ্যারিটি',
    badgeEn: 'For Verified NGOs & Charities',
    titleBn: 'নিজ থানার রেস্তোরাঁ থেকে নিরাপদ উদ্বৃত্ত খাবার সরাসরি সংগ্রহ করুন',
    titleEn: 'Collect Safe Unsold Meals Directly Within Your Thana',
    requirementsBn: 'প্রয়োজন: সংস্থার নাম, সরকারি/সমাজসেবা রেজিস্ট্রেশন নম্বর (Registration No), ঠিকানা ও থানা।',
    requirementsEn: 'Requires: Organization name, official registration number, address, and Dhaka thana.',
    ctaBn: 'এনজিও হিসেবে নিবন্ধন করুন',
    ctaEn: 'Register Your NGO',
    ctaTo: '/register?role=NGO',
    steps: [
      {
        num: '01',
        titleBn: 'রেজিস্ট্রেশন নম্বরসহ আবেদন',
        titleEn: 'Apply With Registration No.',
        descBn: 'সংস্থার নিবন্ধন নম্বর, পরিচালনার ঠিকানা ও ঢাকার নির্দিষ্ট থানা উল্লেখ করে এনজিও অ্যাকাউন্ট খুলুন।',
        descEn: 'Sign up with your verified registration number, street address, and Dhaka service thana.',
      },
      {
        num: '02',
        titleBn: 'Admin ভেরিফিকেশন ও অনুমোদন',
        titleEn: 'Admin Verification & Approval',
        descBn: 'রেজিস্ট্রেশন নম্বর ও তথ্য যাচাই শেষে অনুমোদিত হলে আপনার সংস্থার ড্যাশবোর্ড সক্রিয় হবে।',
        descEn: 'After verifying your credentials, our team activates your dashboard for neighborhood donation offers.',
      },
      {
        num: '03',
        titleBn: 'অফার গ্রহণ ও ডিজিটাল ই-রসিদ',
        titleEn: 'Accept Offers & E-Receipt Handover',
        descBn: 'খাবার নিরাপদ সময়ের মধ্যে অবিক্রীত থাকলে 30 মিনিটের মধ্যে গ্রহণ করুন এবং সংগ্রহের সময় ই-রসিদ পান।',
        descEn: 'Accept nearby offers within the 30-minute window and confirm handover with an official e-receipt.',
      },
    ],
  },
};

export default function AboutPage() {
  const { isBn } = useLanguage();
  const [activeTab, setActiveTab] = useState<'restaurant' | 'ngo'>('restaurant');
  const fetchStats = useCallback(() => getPublicStats(), []);
  const statsState = useAsync(fetchStats, true);

  const guide = ONBOARDING_DATA[activeTab];
  const annualGoal = 2000;
  const mealsSaved = statsState.data?.mealsSaved ?? 0;
  const progressPct = Math.min(100, Math.max(mealsSaved > 0 ? 4 : 0, Math.round((mealsSaved / annualGoal) * 100)));

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-10">
      {/* 1. Split Editorial Mission Hero */}
      <section className="grid grid-cols-1 items-center gap-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-fresh-green">
            {isBn ? 'আমাদের লক্ষ্য ও স্বচ্ছতা' : 'Our Mission & Transparency'}
          </p>
          <h1 className="font-display-serif text-3xl font-bold leading-[1.24] text-dark-text sm:text-4xl lg:text-[42px]">
            {isBn
              ? 'দিন শেষের তাজা খাবার নষ্ট না হয়ে পৌঁছাক সঠিক মানুষের হাতে'
              : 'Turning Closing-Time Surplus into Honest Community Value'}
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-dark-text/75">
            {isBn
              ? 'প্রতিদিন সন্ধ্যায় ঢাকার রেস্তোরাঁ ও বেকারিতে অনেক ভালো খাবার অবিক্রীত থেকে যায়। EcoBite-এর মাধ্যমে ক্রেতারা 60% পর্যন্ত কম দামে নগদে সেই খাবার নিতে পারেন, আর অবিক্রীত নিরাপদ খাবার পৌঁছে যায় এলাকার যাচাইকৃত এনজিওতে।'
              : 'Every evening across Dhaka, wholesome freshly prepared food goes unsold at closing time. EcoBite lets neighbors reserve meals up to 60% off with cash at pickup, while remaining safe food reaches verified local NGOs.'}
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              to="/register?role=RESTAURANT"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary-green px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-fresh-green"
            >
              <Store className="h-4 w-4" aria-hidden="true" />
              <span>{isBn ? 'রেস্তোরাঁ যুক্ত করুন' : 'Join as Restaurant'}</span>
            </Link>
            <Link
              to="/register?role=NGO"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-dark-text transition hover:border-fresh-green hover:text-primary-green"
            >
              <HeartHandshake className="h-4 w-4 text-fresh-green" aria-hidden="true" />
              <span>{isBn ? 'এনজিও হিসেবে যোগ দিন' : 'Join as NGO'}</span>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-slate-200">
            <img
              src="/images/foods/rice-biryani-1.jpg"
              alt={isBn ? 'ঢাকার তাজা কাচ্চি বিরিয়ানি' : 'Fresh Dhaka Kacchi Biryani'}
              className="aspect-[4/5] w-full object-cover"
            />
          </div>
          <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200">
            <img
              src="/images/foods/bakery-1.jpg"
              alt={isBn ? 'তাজা বেকারি ক্রসাঁ ও মাফিন' : 'Freshly baked bakery pastries'}
              className="aspect-[4/5] w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* 2. 4 Verifiable Trust Pillars */}
      <section className="space-y-6">
        <div className="max-w-2xl space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-fresh-green">
            {isBn ? 'কেন EcoBite-এ ভরসা করবেন' : 'Built for Trust & Food Safety'}
          </p>
          <h2 className="text-2xl font-bold text-dark-text sm:text-3xl">
            {isBn ? 'সিস্টেম দ্বারা নিশ্চিত ৪টি নিরাপত্তার স্তম্ভ' : '4 Server-Enforced Trust & Safety Guarantees'}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TRUST_PILLARS.map(({ icon: Icon, titleBn, titleEn, descBn, descEn }) => (
            <div
              key={titleEn}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-soft-bg text-primary-green">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-bold text-dark-text">
                  {isBn ? titleBn : titleEn}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-dark-text/75">
                  {isBn ? descBn : descEn}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Honest Live Impact Dashboard (No Heavy Green Box, True Proportional Progress) */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-fresh-green">
              {isBn ? 'সরাসরি ডাটাবেজ থেকে প্রাপ্ত' : 'Live Database Telemetry'}
            </p>
            <h2 className="mt-1 text-2xl font-bold text-dark-text">
              {isBn ? 'আমাদের সম্মিলিত প্রভাব' : 'Our Real-Time Collective Impact'}
            </h2>
          </div>
          <Link
            to="/marketplace"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-green hover:underline"
          >
            <span>{isBn ? 'লাইভ খাবার দেখুন' : 'Explore Live Meals'}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {statsState.isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-28 animate-pulse rounded-2xl bg-slate-100" />
            ))}
          </div>
        ) : statsState.error || !statsState.data ? (
          <ErrorState
            message={statsState.error ?? 'Could not load impact statistics.'}
            onRetry={() => {
              void statsState.execute();
            }}
          />
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-soft-bg p-5">
                <p className="text-xs font-semibold text-dark-text/65">
                  {isBn ? 'বাঁচানো খাবারের প্যাক' : 'Meals Rescued'}
                </p>
                <p className="mt-2 text-3xl font-extrabold tabular-nums text-primary-green">
                  {mealsSaved.toLocaleString('en-US')}
                </p>
                <p className="mt-1 text-xs text-dark-text/65">
                  {isBn ? 'সফল পিকআপ ও এনজিও অনুদান' : 'Picked up & NGO collected'}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-soft-bg p-5">
                <p className="text-xs font-semibold text-dark-text/65">
                  {isBn ? 'ক্রেতাদের মোট সাশ্রয়' : 'Customer Savings'}
                </p>
                <p className="mt-2 text-3xl font-extrabold tabular-nums text-primary-green">
                  {formatBDT(statsState.data.moneySavedBdt)}
                </p>
                <p className="mt-1 text-xs text-dark-text/65">
                  {isBn ? '60% পর্যন্ত ডাইনামিক ছাড়ে' : 'Saved via closing discounts'}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-soft-bg p-5">
                <p className="text-xs font-semibold text-dark-text/65">
                  {isBn ? 'অনুমোদিত রেস্তোরাঁ' : 'Verified Kitchens'}
                </p>
                <p className="mt-2 text-3xl font-extrabold tabular-nums text-primary-green">
                  {statsState.data.activeRestaurants.toLocaleString('en-US')}
                </p>
                <p className="mt-1 text-xs text-dark-text/65">
                  {isBn ? 'ঢাকার বিভিন্ন থানায় সক্রিয়' : 'Active across Dhaka thanas'}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-soft-bg p-5">
                <p className="text-xs font-semibold text-dark-text/65">
                  {isBn ? 'যাচাইকৃত এনজিও পার্টনার' : 'Partner NGOs'}
                </p>
                <p className="mt-2 text-3xl font-extrabold tabular-nums text-primary-green">
                  {statsState.data.partnerNgos.toLocaleString('en-US')}
                </p>
                <p className="mt-1 text-xs text-dark-text/65">
                  {isBn ? 'নিরাপদ উদ্বৃত্ত খাবার বিতরণে' : 'Collecting unsold surplus'}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-soft-bg p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-dark-text/80">
                <span>
                  {isBn
                    ? `বার্ষিক লক্ষ্যমাত্রার অগ্রগতি: ${mealsSaved.toLocaleString('en-US')} / ${annualGoal.toLocaleString('en-US')} প্যাক`
                    : `Annual Goal Progress: ${mealsSaved.toLocaleString('en-US')} / ${annualGoal.toLocaleString('en-US')} meals`}
                </span>
                <span className="tabular-nums text-primary-green">
                  {Math.round((mealsSaved / annualGoal) * 100)}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-fresh-green transition-all duration-500"
                  style={{ width: `${String(progressPct)}%` }}
                />
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 4. Interactive Partner Onboarding Guide (Restaurant vs NGO) */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-fresh-green">
              {isBn ? 'পার্টনার গাইড' : 'Partner Onboarding'}
            </p>
            <h2 className="mt-1 text-2xl font-bold text-dark-text">
              {isBn ? 'রেস্তোরাঁ ও এনজিও কীভাবে যুক্ত হবেন?' : 'How Restaurants & NGOs Join EcoBite'}
            </h2>
          </div>

          <div
            role="tablist"
            aria-label={isBn ? 'পার্টনার ধরন নির্বাচন' : 'Select partner type'}
            className="inline-flex rounded-xl border border-slate-200 bg-soft-bg p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'restaurant'}
              onClick={() => {
                setActiveTab('restaurant');
              }}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 text-xs font-semibold transition sm:text-sm ${
                activeTab === 'restaurant'
                  ? 'bg-primary-green text-white shadow-xs'
                  : 'text-dark-text/75 hover:text-dark-text'
              }`}
            >
              <Store className="h-4 w-4" aria-hidden="true" />
              <span>{isBn ? 'রেস্তোরাঁ / বেকারি' : 'Restaurants'}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'ngo'}
              onClick={() => {
                setActiveTab('ngo');
              }}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 text-xs font-semibold transition sm:text-sm ${
                activeTab === 'ngo'
                  ? 'bg-primary-green text-white shadow-xs'
                  : 'text-dark-text/75 hover:text-dark-text'
              }`}
            >
              <HeartHandshake className="h-4 w-4" aria-hidden="true" />
              <span>{isBn ? 'এনজিও / চ্যারিটি' : 'Partner NGOs'}</span>
            </button>
          </div>
        </div>

        <div className="mt-6 space-y-6">
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-fresh-green">
              {isBn ? guide.badgeBn : guide.badgeEn}
            </span>
            <h3 className="text-xl font-bold text-dark-text">
              {isBn ? guide.titleBn : guide.titleEn}
            </h3>
            <p className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-soft-bg px-3 py-1.5 text-xs font-medium text-dark-text/80">
              <FileCheck2 className="h-4 w-4 shrink-0 text-primary-green" aria-hidden="true" />
              <span>{isBn ? guide.requirementsBn : guide.requirementsEn}</span>
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {guide.steps.map((step) => (
              <div
                key={step.num}
                className="rounded-2xl border border-slate-200 bg-soft-bg p-5"
              >
                <span className="text-xs font-extrabold tracking-widest text-fresh-green tabular-nums">
                  {step.num}
                </span>
                <h4 className="mt-2 text-base font-bold text-dark-text">
                  {isBn ? step.titleBn : step.titleEn}
                </h4>
                <p className="mt-1.5 text-sm leading-relaxed text-dark-text/75">
                  {isBn ? step.descBn : step.descEn}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <Link
              to={guide.ctaTo}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary-green px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-fresh-green"
            >
              <span>{isBn ? guide.ctaBn : guide.ctaEn}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/request-store"
              className="text-xs font-semibold text-primary-green hover:underline sm:text-sm"
            >
              {isBn
                ? 'কোনো প্রিয় রেস্তোরাঁ যুক্ত দেখতে চান? অনুরোধ করুন →'
                : 'Want to recommend a local restaurant? Request a Store →'}
            </Link>
          </div>
        </div>
      </section>

      {/* 5. Transparent 5-Tier Pricing Ladder & Safety Guide Link */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2 text-primary-green">
            <TrendingDown className="h-5 w-5 text-fresh-green" aria-hidden="true" />
            <h2 className="text-xl font-bold text-dark-text">
              {isBn ? 'স্বচ্ছ 5-ধাপ ডাইনামিক প্রাইসিং' : 'Transparent 5-Tier Dynamic Pricing'}
            </h2>
          </div>
          <p className="text-sm text-dark-text/75">
            {isBn
              ? 'বন্ধের সময় যত কাছে আসে, সার্ভার স্বয়ংক্রিয়ভাবে দাম কমায়—তবে দোকানের নির্ধারিত সর্বনিম্ন দামের নিচে কখনো নামে না।'
              : "Prices adjust automatically across five time windows before closing, never dropping below the restaurant's floor price."}
          </p>
          <ul className="space-y-2 text-sm">
            {PRICING_SCHEDULE.map((tier) => (
              <li
                key={tier.windowEn}
                className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/70 bg-soft-bg px-3.5 py-2.5"
              >
                <span className="flex items-center gap-2 text-dark-text/85">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-primary-green" aria-hidden="true" />
                  {isBn ? tier.windowBn : tier.windowEn}
                </span>
                <span className="shrink-0 whitespace-nowrap rounded-full bg-discount-gold px-2.5 py-0.5 text-xs font-bold tabular-nums text-slate-950">
                  {isBn ? `${tier.discount} ছাড়` : `${tier.discount} OFF`}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col justify-between space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-primary-green">
              <Lock className="h-5 w-5 text-fresh-green" aria-hidden="true" />
              <h2 className="text-xl font-bold text-dark-text">
                {isBn ? 'খাদ্য নিরাপত্তা ও ব্যবহারকারী সুরক্ষা' : 'Food Safety & User Protection'}
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-dark-text/75">
              {isBn
                ? 'খাবার ও পিকআপ সংক্রান্ত যেকোনো সমস্যায় সরাসরি কাস্টমার ও দোকানদার উভয়ই অ্যাডমিনের কাছে রিপোর্ট করতে পারেন। এনজিও অনুদানগুলোর প্রতিটি হ্যান্ডঅফ ডিজিটাল ই-রসিদে রেকর্ড থাকে।'
                : 'Both customers and kitchens can file verified incident reports reviewed by admins, and every NGO donation handover is logged with a digital e-receipt.'}
            </p>
            <div className="rounded-xl border border-slate-200/80 bg-soft-bg p-4 text-sm text-dark-text/80">
              <p className="font-semibold text-primary-green">
                {isBn ? 'রিজার্ভের সময় দাম লক থাকে' : 'Price Locked on Reservation'}
              </p>
              <p className="mt-1 text-xs leading-relaxed">
                {isBn
                  ? 'রিজার্ভ নিশ্চিত করার মুহূর্তে প্রাইসিং সার্ভিস দাম যাচাই করে লক করে দেয়—পিকআপের সময় বাড়তি এক টাকাও দিতে হয় না।'
                  : 'Your checkout price is verified live by our pricing service and locked—zero surprise surcharges at pickup.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/support#food-safety"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-primary-green px-5 py-2 text-sm font-semibold text-white transition hover:bg-fresh-green"
            >
              <span>{isBn ? 'সম্পূর্ণ খাদ্য নিরাপত্তা গাইড' : 'Full Food Safety Guide'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/marketplace"
              className="inline-flex min-h-[42px] items-center rounded-xl border border-slate-200 bg-white px-5 py-2 text-sm font-semibold text-dark-text transition hover:bg-soft-bg"
            >
              {isBn ? 'মার্কেটপ্লেস দেখুন' : 'Browse Marketplace'}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
