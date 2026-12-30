import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  HeartHandshake,
  Leaf,
  ShieldCheck,
  Sparkles,
  Store,
  TrendingDown,
  Users,
} from 'lucide-react';
import { ErrorState } from '../components/ErrorState';
import { useLanguage } from '../context/LanguageContext';
import { useAsync } from '../hooks/useAsync';
import { getPublicStats } from '../services/foods';
import { formatBDT } from '../utils/format';
import { formatDigits } from '../utils/i18n';

const PRICING_SCHEDULE = [
  {
    windowEn: 'More than 4 hours before closing',
    windowBn: 'বন্ধের ৪ ঘণ্টার বেশি বাকি থাকলে',
    discountEn: '0% OFF',
    discountBn: '০% ছাড়',
  },
  {
    windowEn: 'Over 2 hours, up to 4 hours left',
    windowBn: '২ থেকে ৪ ঘণ্টা বাকি থাকলে',
    discountEn: '20% OFF',
    discountBn: '২০% ছাড়',
  },
  {
    windowEn: 'Over 1 hour, up to 2 hours left',
    windowBn: '১ থেকে ২ ঘণ্টা বাকি থাকলে',
    discountEn: '35% OFF',
    discountBn: '৩৫% ছাড়',
  },
  {
    windowEn: 'Over 30 minutes, up to 1 hour left',
    windowBn: '৩০ মিনিট থেকে ১ ঘণ্টা বাকি থাকলে',
    discountEn: '50% OFF',
    discountBn: '৫০% ছাড়',
  },
  {
    windowEn: 'Up to 30 minutes before closing',
    windowBn: '৩০ মিনিট বা কম বাকি থাকলে',
    discountEn: '60% OFF',
    discountBn: '৬০% ছাড়',
  },
];

export default function AboutPage() {
  const { lang, isBn } = useLanguage();
  const fetchStats = useCallback(() => getPublicStats(), []);
  const statsState = useAsync(fetchStats, true);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10">
      {/* Mission Hero */}
      <section className="rounded-3xl border border-fresh-green/20 bg-white p-6 shadow-sm sm:p-10">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-fresh-green/10 px-3 py-1 text-xs font-semibold text-primary-green">
          <Leaf className="h-3.5 w-3.5 text-fresh-green" aria-hidden="true" />
          {isBn ? 'আমাদের লক্ষ্য' : 'Our Mission'}
        </span>
        <h1 className="font-display-serif mt-3 text-3xl font-bold leading-snug text-dark-text sm:text-4xl">
          {isBn
            ? 'দিন শেষের উদ্বৃত্ত খাবারকে সামাজিক মূল্যে রূপান্তর'
            : 'Turning Closing-Time Surplus into Community Value'}
        </h1>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-dark-text/80">
          {isBn
            ? 'প্রতিদিন সন্ধ্যায় ঢাকার বেকারি ও রেস্তোরাঁগুলোতে অনেক ভালো ও তাজা খাবার অবিক্রীত থেকে যায়। EcoBite ব্যবসাগুলোকে লোকসান কমাতে সাহায্য করে এবং ক্রেতা ও যাচাইকৃত এনজিওর কাছে খাবার পৌঁছে দেয়।'
            : 'Every evening, bakeries, restaurants, and kitchens across Dhaka have wholesome, freshly prepared meals left unsold at closing time. EcoBite helps food businesses recover costs while making quality food affordable for students, families, and verified charities.'}
        </p>
      </section>

      {/* Community Impact Bento Grid (Moved cleanly from Home Footer area) */}
      <section className="rounded-3xl bg-primary-green p-6 text-white shadow-sm sm:p-8">
        <div className="mb-6">
          <p className="text-sm text-white/85">
            {isBn
              ? 'প্রতিটি রিজার্ভ করা খাবার এবং এনজিও অনুদান খাদ্য অপচয় কমাতে সাহায্য করে।'
              : 'Every reserved meal and NGO donation keeps fresh food out of landfills.'}
          </p>
        </div>

        {statsState.isLoading ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="h-56 animate-pulse rounded-2xl bg-white/10 lg:col-span-5" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-26 animate-pulse rounded-2xl bg-white/10" />
              ))}
            </div>
          </div>
        ) : statsState.error || !statsState.data ? (
          <ErrorState
            message={statsState.error ?? 'Could not load impact statistics.'}
            onRetry={() => {
              void statsState.execute();
            }}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Featured Highlight Bento Card */}
            <div className="flex flex-col justify-between rounded-2xl border border-white/15 bg-white/10 p-5 lg:col-span-5">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-discount-gold px-3 py-1 text-xs font-bold text-primary-green">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  {isBn ? 'মোট খাদ্য অপচয় রোধ' : 'Total Food Rescued'}
                </span>
                <p className="mt-3 text-4xl font-bold sm:text-5xl">
                  {formatDigits(statsState.data.mealsSaved.toLocaleString('en-US'), lang)}
                </p>
                <p className="mt-1 text-sm text-white/80">
                  {isBn
                    ? 'তাজা খাবারের প্যাক নষ্ট হওয়া থেকে বাঁচানো হয়েছে'
                    : 'Fresh meal packs rescued from landfill waste'}
                </p>
              </div>
              <div className="mt-5 space-y-2 border-t border-white/15 pt-4">
                <div className="flex justify-between text-xs font-semibold text-white/85">
                  <span>{isBn ? 'পরিবেশ সুরক্ষা CO₂ হ্রাস' : 'Estimated CO₂ Avoided'}</span>
                  <span>
                    {isBn
                      ? `${formatDigits(Math.round(statsState.data.mealsSaved * 2.5).toLocaleString('en-US'), lang)} কেজি`
                      : `${Math.round(statsState.data.mealsSaved * 2.5).toLocaleString('en-US')} kg`}
                  </span>
                </div>
                <div className="flex justify-between text-xs font-semibold text-white/85">
                  <span>{isBn ? 'পানি সম্পদ সাশ্রয়' : 'Water Footprint Saved'}</span>
                  <span>
                    {isBn
                      ? `${formatDigits((statsState.data.mealsSaved * 1000).toLocaleString('en-US'), lang)} লিটার`
                      : `${(statsState.data.mealsSaved * 1000).toLocaleString('en-US')} L`}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/15">
                  <div className="h-full w-4/5 rounded-full bg-discount-gold" />
                </div>
              </div>
            </div>

            {/* 4 Bento Sub-Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
              <div className="rounded-2xl border border-white/15 bg-white/10 p-5">
                <p className="text-xs font-semibold text-white/80">
                  {isBn ? 'ক্রেতাদের সাশ্রয়' : 'Customer Savings'}
                </p>
                <p className="mt-1.5 text-3xl font-bold text-discount-gold">
                  {formatBDT(statsState.data.moneySavedBdt, lang)}
                </p>
                <p className="mt-1 text-xs text-white/75">
                  {isBn
                    ? '৬০% পর্যন্ত ডাইনামিক ছাড়ে সাশ্রয়'
                    : 'Saved via dynamic closing-time tiers'}
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-5">
                <p className="text-xs font-semibold text-white/80">
                  {isBn ? 'যাচাইকৃত রেস্তোরাঁ' : 'Verified Restaurants'}
                </p>
                <p className="mt-1.5 text-3xl font-bold">
                  {formatDigits(statsState.data.activeRestaurants, lang)}
                </p>
                <p className="mt-1 text-xs text-white/75">
                  {isBn ? 'ঢাকার বিভিন্ন এলাকায় সক্রিয় কিচেন' : 'Active kitchens across Dhaka'}
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-5">
                <p className="text-xs font-semibold text-white/80">
                  {isBn ? 'সহযোগী এনজিও' : 'Partner NGOs'}
                </p>
                <p className="mt-1.5 text-3xl font-bold">
                  {formatDigits(statsState.data.partnerNgos, lang)}
                </p>
                <p className="mt-1 text-xs text-white/75">
                  {isBn ? 'অবিক্রীত খাবার বিতরণে যুক্ত' : 'Collecting safe unsold leftovers'}
                </p>
              </div>
              <div className="flex flex-col justify-between rounded-2xl border border-white/15 bg-white/10 p-5">
                <p className="text-xs font-semibold text-white/80">
                  {isBn ? 'পেমেন্ট ও নিরাপত্তা' : 'Zero Prepay Model'}
                </p>
                <p className="mt-1.5 text-xl font-bold text-white">
                  {isBn ? 'দোকানে গিয়ে নগদ দিন' : '100% Cash on Pickup'}
                </p>
                <p className="mt-1 text-xs text-white/75">
                  {isBn ? '৬ সংখ্যার কোডে নিরাপদ হ্যান্ডঅফ' : 'Verified by 6-digit counter codes'}
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Pricing Table & NGO Donation Model */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2 text-primary-green">
            <TrendingDown className="h-5 w-5 text-fresh-green" aria-hidden="true" />
            <h2 className="text-xl font-bold text-dark-text">
              {isBn ? 'ডায়নামিক প্রাইসিং ইঞ্জিন' : 'Dynamic Pricing Engine'}
            </h2>
          </div>
          <p className="text-sm text-dark-text/75">
            {isBn
              ? 'বন্ধের সময় যত কাছে আসে, পাঁচটি স্বচ্ছ ধাপে দাম স্বয়ংক্রিয়ভাবে কমে যায়, তবে রেস্তোরাঁর নির্ধারিত সর্বনিম্ন দামের নিচে কখনো নামে না।'
              : "Prices drop automatically across five transparent time windows until closing, never falling below the restaurant's minimum floor price."}
          </p>
          <ul className="space-y-2 text-sm">
            {PRICING_SCHEDULE.map((tier) => (
              <li
                key={tier.windowEn}
                className="flex items-center justify-between gap-2 rounded-lg bg-soft-bg px-3 py-2.5"
              >
                <span className="flex items-center gap-2 text-dark-text/85">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-primary-green" aria-hidden="true" />
                  {isBn ? tier.windowBn : tier.windowEn}
                </span>
                <span className="shrink-0 whitespace-nowrap rounded-full bg-discount-gold px-2.5 py-0.5 text-xs font-bold text-dark-text">
                  {isBn ? tier.discountBn : tier.discountEn}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col justify-between space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-primary-green">
              <HeartHandshake className="h-5 w-5 text-fresh-green" aria-hidden="true" />
              <h2 className="text-xl font-bold text-dark-text">
                {isBn ? 'যাচাইকৃত এনজিও অনুদান' : 'Verified NGO Donations'}
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-dark-text/75">
              {isBn
                ? 'রেস্তোরাঁগুলো অবিক্রীত খাবার নিজেদের এলাকার যাচাইকৃত এনজিওতে নিরাপদ খাওয়ার শেষ সময় (safe_until) উল্লেখ করে সরাসরি দান করতে পারে।'
                : 'Restaurants can donate remaining portions directly to verified NGOs operating in the same Dhaka neighborhood, complete with a food-safety deadline (safe_until).'}
            </p>
            <div className="space-y-2 rounded-xl bg-soft-bg p-4 text-sm text-dark-text/80">
              <p className="flex items-center gap-2 font-semibold text-primary-green">
                <ShieldCheck className="h-4 w-4 text-fresh-green" aria-hidden="true" />
                {isBn ? 'নগদ পিকআপ ও পিকআপ কোড নিরাপত্তা' : 'Trust & Cash-on-Pickup Simplicity'}
              </p>
              <p>
                {isBn
                  ? 'কোনো অনলাইন পেমেন্ট বা বাড়তি ফি নেই: ক্রেতারা ৬ সংখ্যার পিকআপ কোড পান এবং দোকানে গিয়ে নগদ পরিশোধে খাবার সংগ্রহ করেন।'
                  : 'No online wallets or hidden fees: customers receive a unique 6-digit pickup code and pay exact snapshot cash when collecting at the restaurant.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/marketplace"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-primary-green px-5 py-2 text-sm font-semibold text-white transition hover:bg-primary-green/90"
            >
              <span>{isBn ? 'মার্কেটপ্লেস দেখুন' : 'Browse Marketplace'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/register"
              className="inline-flex min-h-[42px] items-center rounded-xl border border-slate-200 bg-white px-5 py-2 text-sm font-semibold text-dark-text transition hover:bg-soft-bg"
            >
              {isBn ? 'EcoBite-এ যুক্ত হোন' : 'Partner With EcoBite'}
            </Link>
          </div>
        </div>
      </section>

      {/* Role Highlights */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <Users className="h-5 w-5 text-fresh-green" aria-hidden="true" />
          <h3 className="mt-2.5 text-base font-bold text-dark-text">
            {isBn ? 'ক্রেতাদের জন্য' : 'For Customers'}
          </h3>
          <p className="mt-1 text-sm text-dark-text/75">
            {isBn
              ? 'দৈনন্দিন খাবারে ৬০% পর্যন্ত সাশ্রয় করুন, প্রিয় রেস্তোরাঁ সেভ করুন ও নিরাপদ পিকআপ কোডে সংগ্রহ করুন।'
              : 'Save up to 60% on fresh closing-time meals with instant pickup codes and zero prepayment.'}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <Store className="h-5 w-5 text-fresh-green" aria-hidden="true" />
          <h3 className="mt-2.5 text-base font-bold text-dark-text">
            {isBn ? 'রেস্তোরাঁর জন্য' : 'For Restaurants'}
          </h3>
          <p className="mt-1 text-sm text-dark-text/75">
            {isBn
              ? 'দিনের শেষে অবিক্রীত খাবার বিক্রি করে ক্ষতি কমান এবং এক ক্লিকে এনজিওর সাথে শেয়ার করুন।'
              : 'Recover costs on unsold dishes before closing and donate remaining packs in one click.'}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <HeartHandshake className="h-5 w-5 text-fresh-green" aria-hidden="true" />
          <h3 className="mt-2.5 text-base font-bold text-dark-text">
            {isBn ? 'এনজিওদের জন্য' : 'For Partner NGOs'}
          </h3>
          <p className="mt-1 text-sm text-dark-text/75">
            {isBn
              ? 'নিজ এলাকার নিরাপদ ও সিলড খাবার সরাসরি সংগ্রহ করে অসহায় মানুষের কাছে পৌঁছে দিন।'
              : 'Receive neighborhood-scoped surplus alerts with food safety deadlines for fast distribution.'}
          </p>
        </div>
      </section>
    </div>
  );
}
