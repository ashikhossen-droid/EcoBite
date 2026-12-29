import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Pause, Play, Sparkles } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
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
    ctaEn: 'Explore Biryani Deals',
    ctaBn: 'বিরিয়ানি অফার দেখুন',
    to: '/marketplace?category=Rice%20%26%20Biryani',
    discountTextEn: 'Up to 60% OFF',
    discountTextBn: 'সর্বোচ্চ ৬০% ছাড়',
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
    ctaBn: 'মিষ্টি ও ডেজার্ট দেখুন',
    to: '/marketplace?category=Desserts',
    discountTextEn: 'Sweet Savings',
    discountTextBn: 'মিষ্টিতে বিশেষ ছাড়',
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
    ctaEn: 'Learn How It Works',
    ctaBn: 'বিস্তারিত জানুন',
    to: '/about',
    discountTextEn: '100% Neighborhood Impact',
    discountTextBn: 'সামাজিক খাদ্য সহায়তা',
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
      className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-dark-text text-white shadow-sm"
      onMouseEnter={() => {
        setIsHovered(true);
      }}
      onMouseLeave={() => {
        setIsHovered(false);
      }}
      aria-roledescription="carousel"
      aria-label={isBn ? 'বিশেষ অফার ক্যারোজেল' : 'Featured deals carousel'}
    >
      <div className="relative aspect-[16/11] w-full sm:aspect-[16/10] lg:aspect-[5/4]">
        <img
          src={current.imageUrl}
          alt={isBn ? current.titleBn : current.titleEn}
          className="h-full w-full object-cover transition duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/15" />

        {/* Top badges & Play/Pause */}
        <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-discount-gold px-3 py-1 text-xs font-bold text-primary-green shadow-xs">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {isBn ? current.discountTextBn : current.discountTextEn}
          </span>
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
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-xs transition hover:bg-black/75"
          >
            {userPaused ? (
              <Play className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Pause className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Slide Content */}
        <div className="absolute inset-x-4 bottom-12 space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-discount-gold">
            {isBn ? current.badgeBn : current.badgeEn}
          </p>
          <h2 className="text-lg font-bold leading-snug text-white sm:text-xl">
            {isBn ? current.titleBn : current.titleEn}
          </h2>
          <p className="line-clamp-2 text-xs text-white/85 sm:text-sm">
            {isBn ? current.subtitleBn : current.subtitleEn}
          </p>
          <div className="pt-1">
            <Link
              to={current.to}
              className="inline-flex min-h-[36px] items-center rounded-lg bg-fresh-green px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-fresh-green/90"
            >
              {isBn ? current.ctaBn : current.ctaEn}
            </Link>
          </div>
        </div>

        {/* Bottom Controls: Prev, Dots, Next */}
        <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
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
                className={`h-2 rounded-full transition-all ${
                  idx === activeIndex ? 'w-6 bg-discount-gold' : 'w-2 bg-white/55 hover:bg-white'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={goPrev}
              aria-label={isBn ? 'আগের স্লাইড' : 'Previous slide'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white transition hover:bg-black/80"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label={isBn ? 'পরের স্লাইড' : 'Next slide'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white transition hover:bg-black/80"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
