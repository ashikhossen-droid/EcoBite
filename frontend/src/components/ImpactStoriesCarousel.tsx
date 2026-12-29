import { useState } from 'react';
import { ChevronLeft, ChevronRight, HeartHandshake, Quote, ShieldCheck, UserCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface ImpactStory {
  id: string;
  roleEn: string;
  roleBn: string;
  authorEn: string;
  authorBn: string;
  areaEn: string;
  areaBn: string;
  quoteEn: string;
  quoteBn: string;
  metricEn: string;
  metricBn: string;
  kind: 'customer' | 'restaurant' | 'ngo';
}

const IMPACT_STORIES: ImpactStory[] = [
  {
    id: 'story-1',
    roleEn: 'Verified Customer',
    roleBn: 'নিয়মিত ক্রেতা',
    authorEn: 'Nusrat Jahan',
    authorBn: 'নুসরাত জাহান',
    areaEn: 'Dhanmondi',
    areaBn: 'ধানমন্ডি',
    quoteEn:
      'Rescuing evening kacchi and bakery boxes at 50–60% off saved my student budget while keeping good meals from going to waste.',
    quoteBn:
      'সন্ধ্যায় ৫০–৬০% ছাড়ে কাচ্চি ও বেকারি বক্স নিয়ে আমার ছাত্রাবস্থার খরচ কমেছে, আবার ভালো খাবারও নষ্ট হয়নি।',
    metricEn: 'Saved ৳4,200+ this month',
    metricBn: 'এই মাসে সাশ্রয় ৳৪,২০০+',
    kind: 'customer',
  },
  {
    id: 'story-2',
    roleEn: 'Partner Restaurant',
    roleBn: 'পার্টনার রেস্তোরাঁ',
    authorEn: 'Dhaka Kitchen House',
    authorBn: 'ঢাকা কিচেন হাউস',
    areaEn: 'Dhanmondi',
    areaBn: 'ধানমন্ডি',
    quoteEn:
      'Instead of throwing away unsold portions at 10 PM, we sell 80% via Cash on Pickup and donate the rest to Asha Food Relief.',
    quoteBn:
      'রাত ১০টায় অবিক্রীত খাবার ফেলে না দিয়ে এখন ৮০% নগদ পিকআপে বিক্রি হয় আর বাকিটা আশা ফুড রিলিফে পৌঁছে যায়।',
    metricEn: '92% less daily food waste',
    metricBn: 'দৈনিক অপচয় ৯২% কমেছে',
    kind: 'restaurant',
  },
  {
    id: 'story-3',
    roleEn: 'Partner NGO',
    roleBn: 'যাচাইকৃত এনজিও',
    authorEn: 'Asha Food Relief',
    authorBn: 'আশা ফুড রিলিফ',
    areaEn: 'Dhanmondi',
    areaBn: 'ধানমন্ডি',
    quoteEn:
      'Area-scoped alerts let our volunteers pick up safe, sealed meal packs within 20 minutes and distribute them the same night.',
    quoteBn:
      'এলাকাভিত্তিক অ্যালার্টের কারণে আমাদের স্বেচ্ছাসেবীরা ২০ মিনিটের মধ্যে নিরাপদ খাবার সংগ্রহ করে রাতেই বিতরণ করতে পারেন।',
    metricEn: '180+ warm meals shared',
    metricBn: '১৮০+ গরম খাবার বিতরণ',
    kind: 'ngo',
  },
];

export function ImpactStoriesCarousel() {
  const { isBn } = useLanguage();
  const [index, setIndex] = useState(0);

  const story = IMPACT_STORIES[index];

  const Icon =
    story.kind === 'customer'
      ? UserCheck
      : story.kind === 'ngo'
        ? HeartHandshake
        : ShieldCheck;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-dark-text">
            {isBn ? 'কমিউনিটির বাস্তব অভিজ্ঞতা' : 'Stories from Our Community'}
          </h2>
          <p className="text-sm text-dark-text/70">
            {isBn
              ? 'ক্রেতা, রেস্তোরাঁ ও এনজিও কীভাবে একসাথে খাদ্য অপচয় কমাচ্ছে।'
              : 'How neighborhood diners, kitchens, and NGOs cut food waste together.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setIndex((prev) => (prev - 1 + IMPACT_STORIES.length) % IMPACT_STORIES.length);
            }}
            aria-label={isBn ? 'আগের গল্প' : 'Previous story'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-dark-text transition hover:border-fresh-green hover:text-primary-green"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              setIndex((prev) => (prev + 1) % IMPACT_STORIES.length);
            }}
            aria-label={isBn ? 'পরের গল্প' : 'Next story'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-dark-text transition hover:border-fresh-green hover:text-primary-green"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <article className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="max-w-3xl space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-fresh-green/10 px-3 py-1 text-xs font-semibold text-primary-green">
                <Icon className="h-3.5 w-3.5 text-fresh-green" aria-hidden="true" />
                {isBn ? story.roleBn : story.roleEn}
              </span>
              <span className="rounded-full bg-discount-gold/25 px-3 py-1 text-xs font-bold text-primary-green">
                {isBn ? story.metricBn : story.metricEn}
              </span>
            </div>

            <div className="flex items-start gap-2.5">
              <Quote className="mt-1 h-5 w-5 shrink-0 text-fresh-green/60" aria-hidden="true" />
              <p className="text-base leading-relaxed text-dark-text sm:text-lg">
                {isBn ? story.quoteBn : story.quoteEn}
              </p>
            </div>

            <p className="text-sm font-bold text-dark-text">
              {isBn ? story.authorBn : story.authorEn}{' '}
              <span className="font-normal text-dark-text/65">
                • {isBn ? story.areaBn : story.areaEn}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-1.5 self-end sm:self-center">
            {IMPACT_STORIES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setIndex(idx);
                }}
                aria-label={isBn ? `গল্প ${String(idx + 1)}` : `Story ${String(idx + 1)}`}
                className={`h-2 rounded-full transition-all ${
                  idx === index ? 'w-6 bg-primary-green' : 'w-2 bg-slate-300 hover:bg-slate-400'
                }`}
              />
            ))}
          </div>
        </div>
      </article>
    </section>
  );
}
