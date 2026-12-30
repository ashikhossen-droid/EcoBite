import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Flame } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { FoodItem } from '../types';
import { calculateDynamicPrice } from '../utils/pricing';
import { FoodCard } from './FoodCard';

interface FoodRailCarouselProps {
  foods: FoodItem[];
  nowMs: number;
}

export function FoodRailCarousel({ foods, nowMs }: FoodRailCarouselProps) {
  const { isBn } = useLanguage();
  const railRef = useRef<HTMLDivElement | null>(null);

  if (foods.length === 0) return null;

  const scrollByCard = (direction: 'left' | 'right') => {
    const el = railRef.current;
    if (!el) return;
    const distance = Math.max(260, Math.round(el.clientWidth * 0.8));
    el.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-bold text-red-700">
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            {isBn ? 'দ্রুত শেষ হচ্ছে' : 'Ending Very Soon'}
          </span>
          <h2 className="mt-1 text-2xl font-bold text-dark-text">
            {isBn ? 'এখনই শেষ হচ্ছে — ফ্ল্যাশ ডিল' : 'Last-Chance Flash Deals'}
          </h2>
          <p className="text-sm text-dark-text/70">
            {isBn
              ? 'সবচেয়ে কম সময় বাকি থাকা খাবারগুলোতে এখন সর্বোচ্চ ছাড় চলছে।'
              : 'Meals closest to closing time with steep automatic discounts.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              scrollByCard('left');
            }}
            aria-label={isBn ? 'বামে স্ক্রল করুন' : 'Scroll deals left'}
            className="hidden h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-dark-text shadow-xs transition hover:border-fresh-green hover:text-primary-green sm:inline-flex"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              scrollByCard('right');
            }}
            aria-label={isBn ? 'ডানে স্ক্রল করুন' : 'Scroll deals right'}
            className="hidden h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-dark-text shadow-xs transition hover:border-fresh-green hover:text-primary-green sm:inline-flex"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
          <Link
            to="/marketplace?sort=closing_soon"
            className="inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2 text-sm font-semibold text-primary-green hover:underline"
          >
            <span>{isBn ? 'সব দেখুন' : 'See all'}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div
        ref={railRef}
        className="scrollbar-none -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2"
      >
        {foods.map((food) => {
          const priced = calculateDynamicPrice(
            food.originalPrice,
            food.minPrice,
            food.closingTime,
            nowMs
          );
          return (
            <div
              key={food.id}
              className="w-[280px] shrink-0 snap-start sm:w-[300px]"
            >
              <FoodCard
                food={{
                  id: food.id,
                  name: food.name,
                  nameBn: food.nameBn,
                  category: food.category,
                  restaurantId: food.restaurantId,
                  restaurantName: food.restaurantName,
                  area: food.area,
                  imageUrl: food.imageUrl,
                  originalPrice: food.originalPrice,
                  minPrice: food.minPrice,
                  currentPrice: priced.currentPrice,
                  quantityLeft: food.quantity,
                  closingTime: food.closingTime,
                  isSurpriseBag: food.isSurpriseBag,
                }}
                nowMs={nowMs}
                to={`/foods/${food.id}`}
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}
