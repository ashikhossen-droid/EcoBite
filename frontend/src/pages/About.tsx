import { Link } from 'react-router-dom';
import { Clock, HeartHandshake, Leaf, ShieldCheck, TrendingDown } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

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
  const { isBn } = useLanguage();

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-fresh-green/10 px-3 py-1 text-xs font-semibold text-primary-green">
          <Leaf className="h-3.5 w-3.5 text-fresh-green" aria-hidden="true" />
          {isBn ? 'আমাদের লক্ষ্য' : 'Our Mission'}
        </span>
        <h1 className="mt-3 text-3xl font-bold text-dark-text sm:text-4xl">
          {isBn
            ? 'দিন শেষের উদ্বৃত্ত খাবারকে সামাজিক মূল্যে রূপান্তর'
            : 'Turning Closing-Time Surplus into Community Value'}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-dark-text/80">
          {isBn
            ? 'প্রতিদিন সন্ধ্যায় ঢাকার বেকারি ও রেস্তোরাঁগুলোতে অনেক ভালো ও তাজা খাবার অবিক্রীত থেকে যায়। EcoBite ব্যবসাগুলোকে লোকসান কমাতে সাহায্য করে এবং ক্রেতা ও যাচাইকৃত এনজিওর কাছে খাবার পৌঁছে দেয়।'
            : 'Every evening, bakeries, restaurants, and kitchens across Dhaka have wholesome, freshly prepared meals left unsold at closing time. EcoBite helps food businesses recover costs while making quality food affordable for students, families, and verified charities.'}
        </p>
      </section>

      <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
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
                className="flex items-center justify-between gap-2 rounded-lg bg-soft-bg px-3 py-2"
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

        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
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
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/marketplace"
              className="inline-flex min-h-[42px] items-center rounded-lg bg-primary-green px-5 py-2 text-sm font-semibold text-white transition hover:bg-primary-green/90"
            >
              {isBn ? 'মার্কেটপ্লেস দেখুন' : 'Browse Marketplace'}
            </Link>
            <Link
              to="/register"
              className="inline-flex min-h-[42px] items-center rounded-lg border border-slate-200 bg-white px-5 py-2 text-sm font-semibold text-dark-text transition hover:bg-soft-bg"
            >
              {isBn ? 'EcoBite-এ যুক্ত হোন' : 'Partner With EcoBite'}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
