import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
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
  samplePrice: number;
  originalPrice: number;
  areaEn: string;
  areaBn: string;
}

const HERO_SLIDES: PromoSlide[] = [
  {
    id: 'slide-biryani',
    imageUrl: '/images/foods/rice-biryani-1.jpg',
    badgeEn: 'Royal Flavors',
    badgeBn: 'ঐতিহ্যবাহী স্বাদ',
    titleEn: 'Steaming royal flavors, now within reach.',
    titleBn: 'ধোঁয়া ওঠা স্বাদ, এখন হাতের নাগালে।',
    subtitleEn: 'Reserve freshly cooked biryani from trusted Dhaka kitchens and pay cash at pickup.',
    subtitleBn: 'সন্ধ্যার পর পছন্দের বিরিয়ানি রিজার্ভ করুন—দোকানে গিয়ে নগদ পরিশোধে সংগ্রহ করুন।',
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
    badgeEn: 'Artisan Bakery',
    badgeBn: 'তাজা বেকারি',
    titleEn: 'Warm comfort in every golden bite.',
    titleBn: 'তাজা বেক করা প্রতিটি কামড়ে আনন্দ।',
    subtitleEn: 'Enjoy freshly baked croissants, muffins, and pastries before they go to waste.',
    subtitleBn: 'সারাদিনের সেরা ক্রসাঁ, মাফিন ও পেস্ট্রি ব্যাগ—নষ্ট না হয়ে আপনার টেবিলে।',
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
    badgeEn: 'Sweet Heritage',
    badgeBn: 'মিষ্টি মুহূর্ত',
    titleEn: 'Sweet moments, smarter savings.',
    titleBn: 'মিষ্টি মুহূর্তে, স্মার্ট সাশ্রয়।',
    subtitleEn: 'From clay-pot Mishti Doi to creamy Roshmalai—rescued fresh every evening.',
    subtitleBn: 'মাটির হাঁড়ির মিষ্টি দই থেকে রসমালাই—নিরাপদে সংগ্রহ করুন পছন্দের রেস্তোরাঁ থেকে।',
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
    badgeEn: 'Zero Waste',
    badgeBn: 'শূন্য অপচয়',
    titleEn: 'Save food. Save money. Save the planet.',
    titleBn: 'খাবার বাঁচান। টাকা বাঁচান। পৃথিবী বাঁচান।',
    subtitleEn: 'Safe unsold meals reach verified NGOs—ensuring not a single meal goes to waste.',
    subtitleBn: 'অবিক্রীত নিরাপদ খাবার পৌঁছে যায় যাচাইকৃত এনজিওর হাতে—একটিও দানা নষ্ট নয়।',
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

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4500);
    return () => {
      window.clearInterval(timer);
    };
  }, []);

  const goPrev = () => {
    setActiveIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  return (
    <section
      className="group/hero relative w-full overflow-hidden bg-slate-950"
      aria-roledescription="carousel"
      aria-label={isBn ? 'বিশেষ অফার ক্যারোজেল' : 'Featured deals carousel'}
    >
      {/* Full-bleed clean responsive background images (100svh edge-to-edge) */}
      <div className="relative min-h-[100svh] w-full">
        {HERO_SLIDES.map((slide, idx) => (
          <img
            key={slide.id}
            src={slide.imageUrl}
            alt={isBn ? slide.titleBn : slide.titleEn}
            className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-1000 ${
              idx === activeIndex
                ? 'ecobite-hero-zoom opacity-100'
                : 'pointer-events-none opacity-0'
            }`}
          />
        ))}
        {/* Clean editorial gradient scrim (readable top bar + bottom text) */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/88 via-slate-950/35 to-slate-950/45" />

        {/* Subtle side arrows visible only on hover (desktop) */}
        <button
          type="button"
          onClick={goPrev}
          aria-label={isBn ? 'আগের স্লাইড' : 'Previous slide'}
          className="absolute top-1/2 left-4 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/30 text-white opacity-0 backdrop-blur-md transition hover:bg-black/55 group-hover/hero:opacity-100 md:inline-flex"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={goNext}
          aria-label={isBn ? 'পরের স্লাইড' : 'Next slide'}
          className="absolute top-1/2 right-4 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/30 text-white opacity-0 backdrop-blur-md transition hover:bg-black/55 group-hover/hero:opacity-100 md:inline-flex"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* Smoothly Animated Per-Slide Dialogue */}
        <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-6xl flex-col justify-end px-4 pb-20 pt-24 sm:px-6 sm:pb-24">
          <div className="relative min-h-[150px] max-w-2xl sm:min-h-[180px]">
            {HERO_SLIDES.map((slide, idx) => (
              <div
                key={slide.id}
                aria-hidden={idx !== activeIndex}
                className={`space-y-4 transition-all duration-700 ease-out ${
                  idx === activeIndex
                    ? 'relative translate-y-0 opacity-100'
                    : 'pointer-events-none absolute inset-x-0 bottom-0 translate-y-4 opacity-0'
                }`}
              >
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-400">
                  {isBn ? slide.badgeBn : slide.badgeEn}
                </p>
                <h1 className="font-display-serif text-3xl font-bold leading-[1.2] tracking-tight text-white drop-shadow-sm sm:text-5xl lg:text-6xl">
                  {isBn ? slide.titleBn : slide.titleEn}
                </h1>
                <p className="max-w-xl text-sm leading-relaxed text-white/90 sm:text-base lg:text-lg">
                  {isBn ? slide.subtitleBn : slide.subtitleEn}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Minimal Centered Slide Dots */}
        <div className="absolute inset-x-0 bottom-6 z-10 flex items-center justify-center gap-2">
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
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === activeIndex
                  ? 'w-7 bg-white'
                  : 'w-1.5 bg-white/45 hover:bg-white/75'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
