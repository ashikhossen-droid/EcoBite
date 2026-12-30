import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pause,
  Play,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { formatBDT } from '../utils/format';
import { formatDigits } from '../utils/i18n';

interface PromoSlide {
  id: string;
  imageUrl: string;
  badgeEn: string;
  badgeBn: string;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  ctaEn: string;
  ctaBn: string;
  to: string;
  discountTextEn: string;
  discountTextBn: string;
  samplePrice: number;
  originalPrice: number;
  areaEn: string;
  areaBn: string;
}

const HERO_SLIDES: PromoSlide[] = [
  {
    id: 'slide-biryani',
    imageUrl: '/images/foods/rice-biryani-1.jpg',
    badgeEn: 'Closing-Time Flash Deals',
    badgeBn: 'বন্ধের আগের ফ্ল্যাশ ডিল',
    titleEn: 'Hot Kacchi & Biryani up to 60% Off',
    titleBn: 'গরম কাচ্চি ও বিরিয়ানিতে ৬০% পর্যন্ত ছাড়',
    subtitleEn: 'Reserve before kitchen closing in Dhanmondi, Gulshan & Uttara.',
    subtitleBn: 'ধানমন্ডি, গুলশান ও উত্তরার বিশ্বস্ত রেস্তোরাঁ থেকে নগদ পিকআপে সংগ্রহ করুন।',
    ctaEn: 'Explore Biryani',
    ctaBn: 'বিরিয়ানি দেখুন',
    to: '/marketplace?category=Rice%20%26%20Biryani',
    discountTextEn: 'Up to 60% OFF',
    discountTextBn: 'সর্বোচ্চ ৬০% ছাড়',
    samplePrice: 160,
    originalPrice: 400,
    areaEn: 'Dhanmondi',
    areaBn: 'ধানমন্ডি',
  },
  {
    id: 'slide-bakery',
    imageUrl: '/images/foods/bakery-1.jpg',
    badgeEn: 'Surprise Pastry Bags',
    badgeBn: 'সারপ্রাইজ বেকারি ব্যাগ',
    titleEn: 'Fresh Croissants, Muffins & Cakes',
    titleBn: 'সদ্য বেক করা ক্রসাঁ, মাফিন ও পেস্ট্রি ব্যাগ',
    subtitleEn: 'Zero-waste bakery bundles packed fresh each evening at half price.',
    subtitleBn: 'অর্ধেক দামে তাজা বেকারি বান্ডেল—দোকানে গিয়ে নগদ পরিশোধ করুন।',
    ctaEn: 'Browse Bakery',
    ctaBn: 'বেকারি দেখুন',
    to: '/marketplace?category=Bakery',
    discountTextEn: '50% Evening Drop',
    discountTextBn: 'সন্ধ্যায় ৫০% ছাড়',
    samplePrice: 160,
    originalPrice: 320,
    areaEn: 'Gulshan',
    areaBn: 'গুলশান',
  },
  {
    id: 'slide-desserts',
    imageUrl: '/images/foods/desserts-2.jpg',
    badgeEn: 'Traditional Sweets',
    badgeBn: 'ঐতিহ্যবাহী মিষ্টি ও ডেজার্ট',
    titleEn: 'Mishti Doi, Roshmalai & Brownies',
    titleBn: 'বগুড়ার মিষ্টি দই, রসমালাই ও ব্রাউনি',
    subtitleEn: 'Save rich desserts before closing while supporting zero landfill waste.',
    subtitleBn: 'অতিরিক্ত মিষ্টি নষ্ট হওয়া রোধ করুন সাশ্রয়ী মূল্যে।',
    ctaEn: 'See Desserts',
    ctaBn: 'মিষ্টি দেখুন',
    to: '/marketplace?category=Desserts',
    discountTextEn: 'Sweet Savings',
    discountTextBn: 'মিষ্টিতে বিশেষ ছাড়',
    samplePrice: 160,
    originalPrice: 320,
    areaEn: 'Uttara',
    areaBn: 'উত্তরা',
  },
  {
    id: 'slide-ngo',
    imageUrl: '/images/foods/snacks-1.jpg',
    badgeEn: 'Zero-Waste Community',
    badgeBn: 'শূন্য অপচয় কমিউনিটি',
    titleEn: 'Unclaimed Food Goes to Verified NGOs',
    titleBn: 'অবিক্রীত খাবার পৌঁছে যায় যাচাইকৃত এনজিওতে',
    subtitleEn: 'Every neighborhood kitchen can donate safe leftovers within minutes.',
    subtitleBn: 'প্রতিটি এলাকার রেস্তোরাঁ নিরাপদ উদ্বৃত্ত খাবার এনজিওতে দান করতে পারে।',
    ctaEn: 'How It Works',
    ctaBn: 'বিস্তারিত জানুন',
    to: '/about',
    discountTextEn: 'Zero Food Waste',
    discountTextBn: 'সামাজিক খাদ্য সহায়তা',
    samplePrice: 80,
    originalPrice: 160,
    areaEn: 'Mirpur',
    areaBn: 'মিরপুর',
  },
];

export function HeroCarousel() {
  const { lang, isBn } = useLanguage();
  const [activeIndex, setActiveIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const effectivePaused = userPaused || isHovered;

  useEffect(() => {
    if (effectivePaused) return;
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4500);
    return () => {
      window.clearInterval(timer);
    };
  }, [effectivePaused]);

  const current = HERO_SLIDES[activeIndex];

  const goPrev = () => {
    setActiveIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  return (
    <div
      className="relative overflow-hidden rounded-3xl border border-fresh-green/20 bg-white shadow-md"
      onMouseEnter={() => {
        setIsHovered(true);
      }}
      onMouseLeave={() => {
        setIsHovered(false);
      }}
      aria-roledescription="carousel"
      aria-label={isBn ? 'বিশেষ অফার ক্যারোজেল' : 'Featured deals carousel'}
    >
      <div className="relative h-[320px] w-full sm:h-[380px] lg:h-[420px]">
        <img
          src={current.imageUrl}
          alt={isBn ? current.titleBn : current.titleEn}
          className="h-full w-full object-cover transition duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />

        {/* Top Row: Discount Pill + Area & Play/Pause */}
        <div className="absolute inset-x-3.5 top-3.5 flex items-center justify-between gap-2 sm:inset-x-6 sm:top-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-discount-gold px-3 py-1 text-[11px] font-bold text-primary-green shadow-xs sm:px-3.5 sm:text-xs">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {isBn ? current.discountTextBn : current.discountTextEn}
            </span>
            <span className="hidden items-center gap-1 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white sm:inline-flex">
              <Clock className="h-3.5 w-3.5 text-discount-gold" aria-hidden="true" />
              {isBn ? current.areaBn : current.areaEn}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setUserPaused((prev) => !prev);
            }}
            aria-label={
              userPaused
                ? isBn
                  ? 'স্লাইড চালু করুন'
                  : 'Play carousel'
                : isBn
                  ? 'স্লাইড থামান'
                  : 'Pause carousel'
            }
            aria-pressed={userPaused}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/80"
          >
            {userPaused ? (
              <Play className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Pause className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Slide Content */}
        <div className="absolute inset-x-4 bottom-4 space-y-2 sm:inset-x-6 sm:bottom-6">
          <p className="text-xs font-bold uppercase tracking-wider text-discount-gold">
            {isBn ? current.badgeBn : current.badgeEn}
          </p>
          <h2 className="max-w-2xl text-xl font-bold leading-snug text-white sm:text-3xl">
            {isBn ? current.titleBn : current.titleEn}
          </h2>
          <p className="line-clamp-2 max-w-xl text-xs text-white/90 sm:text-sm">
            {isBn ? current.subtitleBn : current.subtitleEn}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="inline-flex items-baseline gap-2 rounded-lg bg-white px-3.5 py-1.5 shadow-xs">
              <span className="text-lg font-bold text-primary-green">
                {formatBDT(current.samplePrice, lang)}
              </span>
              <span className="text-xs text-dark-text/50 line-through">
                {formatBDT(current.originalPrice, lang)}
              </span>
            </div>

            <Link
              to={current.to}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-fresh-green px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-fresh-green/90 sm:text-sm"
            >
              <span>{isBn ? current.ctaBn : current.ctaEn}</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom Thumbnail Strip + Arrows */}
      <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-white px-4 py-3">
        <div className="flex items-center gap-2">
          {HERO_SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => {
                setActiveIndex(idx);
              }}
              aria-label={
                isBn
                  ? `স্লাইড ${formatDigits(idx + 1, lang)}`
                  : `Go to slide ${String(idx + 1)}`
              }
              aria-current={idx === activeIndex}
              className={`h-10 w-14 overflow-hidden rounded-lg border-2 transition sm:h-11 sm:w-16 ${
                idx === activeIndex
                  ? 'border-primary-green ring-2 ring-fresh-green/30'
                  : 'border-transparent opacity-65 hover:opacity-100'
              }`}
            >
              <img src={slide.imageUrl} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={goPrev}
            aria-label={isBn ? 'আগের স্লাইড' : 'Previous slide'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-soft-bg text-dark-text transition hover:border-fresh-green hover:text-primary-green"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label={isBn ? 'পরের স্লাইড' : 'Next slide'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-soft-bg text-dark-text transition hover:border-fresh-green hover:text-primary-green"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
