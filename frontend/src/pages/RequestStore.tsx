import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CheckCircle2, MapPin, Send, Store } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { isMockMode } from '../services/auth';
import {
  createStoreRequestApi,
  getStoreRequestsApi,
  voteStoreRequestApi,
} from '../services/extras';
import { AREAS } from '../types';
import { formatDigits, translateArea } from '../utils/i18n';

interface StoreRequestItem {
  id: string;
  restaurantName: string;
  area: string;
  note: string;
  votes: number;
}

const REQUESTS_STORAGE_KEY = 'ecobite_store_requests_v1';

const SEED_REQUESTS: StoreRequestItem[] = [
  {
    id: 'req-1',
    restaurantName: "Sultan's Dine Banani",
    area: 'Banani',
    note: 'Evening biryani surplus packs',
    votes: 19,
  },
  {
    id: 'req-2',
    restaurantName: 'North End Coffee Roasters',
    area: 'Gulshan',
    note: 'Closing-time croissants & pastries',
    votes: 14,
  },
];

export default function RequestStorePage() {
  const { lang, isBn } = useLanguage();
  const [restaurantName, setRestaurantName] = useState('');
  const [area, setArea] = useState<string>(AREAS[0]);
  const [customArea, setCustomArea] = useState('');
  const [note, setNote] = useState('');

  const [requests, setRequests] = useState<StoreRequestItem[]>(() => {
    try {
      const raw = window.localStorage.getItem(REQUESTS_STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed as StoreRequestItem[];
      }
    } catch {
      // Ignore storage unavailability
    }
    return SEED_REQUESTS;
  });

  useEffect(() => {
    if (isMockMode()) return;
    let active = true;
    void getStoreRequestsApi()
      .then((rows) => {
        if (!active || rows.length === 0) return;
        setRequests(
          rows.map((r) => ({
            id: r.id,
            restaurantName: r.shopName,
            area: r.areaName,
            note: r.note,
            votes: r.votes,
          }))
        );
      })
      .catch(() => {
        // Keep local fallback if backend offline
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(REQUESTS_STORAGE_KEY, JSON.stringify(requests));
    } catch {
      // Ignore storage unavailability
    }
  }, [requests]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (restaurantName.trim().length < 2) {
      toast.error(isBn ? 'রেস্তোরাঁ বা বেকারির নাম লিখুন।' : 'Please enter a restaurant or bakery name.');
      return;
    }

    const chosenArea = customArea.trim() || area;
    const item: StoreRequestItem = {
      id: `req-${String(Date.now())}`,
      restaurantName: restaurantName.trim(),
      area: chosenArea,
      note: note.trim(),
      votes: 1,
    };

    setRequests((prev) => [item, ...prev]);
    setRestaurantName('');
    setCustomArea('');
    setNote('');

    if (!isMockMode()) {
      void createStoreRequestApi({
        shopName: item.restaurantName,
        areaName: item.area,
        note: item.note,
      })
        .then((saved) => {
          setRequests((prev) =>
            prev.map((r) =>
              r.id === item.id
                ? {
                    id: saved.id,
                    restaurantName: saved.shopName,
                    area: saved.areaName,
                    note: saved.note,
                    votes: saved.votes,
                  }
                : r
            )
          );
        })
        .catch(() => {
          // Keep optimistic local item
        });
    }

    toast.success(
      isBn
        ? 'আপনার অনুরোধটি যোগ করা হয়েছে! দ্রুতই দল এটি পর্যালোচনা করবে।'
        : 'Store request submitted! Our onboarding team reviews popular requests first.'
    );
  };

  const handleVote = (id: string) => {
    setRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, votes: r.votes + 1 } : r))
    );
    if (!isMockMode() && !id.startsWith('req-')) {
      void voteStoreRequestApi(id).catch(() => {
        // Ignore network error after optimistic update
      });
    }
    toast.success(isBn ? 'ভোট যুক্ত হয়েছে!' : 'Vote added!');
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10">
      <section className="rounded-3xl border border-fresh-green/20 bg-white p-6 shadow-sm sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-fresh-green/10 px-3 py-1 text-xs font-bold text-primary-green">
          <MapPin className="h-3.5 w-3.5 text-fresh-green" aria-hidden="true" />
          {isBn ? 'নতুন এলাকা ও দোকান অনুরোধ' : 'Tell Us Where Next'}
        </span>
        <h1 className="font-display-serif mt-3 text-3xl font-bold text-dark-text sm:text-4xl">
          {isBn
            ? 'আপনার পছন্দের রেস্তোরাঁ বা এলাকা EcoBite-এ চান?'
            : 'Request a Restaurant or Neighborhood'}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-dark-text/75 sm:text-base">
          {isBn
            ? 'আপনার এলাকার কোন বেকারি, বিরিয়ানি হাউস বা ক্যাফেকে EcoBite-এ দেখতে চান জানান—সবচেয়ে বেশি ভোট পাওয়া দোকানগুলোতে আমরা আগে যোগাযোগ করি।'
            : 'Tell us which local bakery, kitchen, or neighborhood you want to see on EcoBite next.'}
        </p>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-6"
        >
          <h2 className="flex items-center gap-2 text-lg font-bold text-dark-text">
            <Store className="h-5 w-5 text-fresh-green" aria-hidden="true" />
            {isBn ? 'নতুন অনুরোধ পাঠান' : 'Submit Store Suggestion'}
          </h2>

          <div>
            <label htmlFor="req-store-name" className="mb-1 block text-xs font-semibold text-dark-text">
              {isBn ? 'রেস্তোরাঁ / বেকারির নাম' : 'Restaurant / Bakery Name'}
            </label>
            <input
              id="req-store-name"
              type="text"
              required
              value={restaurantName}
              onChange={(e) => {
                setRestaurantName(e.target.value);
              }}
              placeholder={isBn ? 'যেমন: নান্না বিরিয়ানি বা বেকারি শপ' : 'e.g. Star Kabab & Restaurant'}
              className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="req-area" className="mb-1 block text-xs font-semibold text-dark-text">
                {isBn ? 'ঢাকা এলাকা' : 'Dhaka Neighborhood'}
              </label>
              <select
                id="req-area"
                value={area}
                onChange={(e) => {
                  setArea(e.target.value);
                }}
                className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
              >
                {AREAS.map((a) => (
                  <option key={a} value={a}>
                    {translateArea(a, lang)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="req-custom-area" className="mb-1 block text-xs font-semibold text-dark-text">
                {isBn ? 'অন্য এলাকা (ঐচ্ছিক)' : 'Other Area (Optional)'}
              </label>
              <input
                id="req-custom-area"
                type="text"
                value={customArea}
                onChange={(e) => {
                  setCustomArea(e.target.value);
                }}
                placeholder={isBn ? 'যেমন: খিলগাঁও / বেলি রোড' : 'e.g. Khilgaon / Bailey Road'}
                className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="req-note" className="mb-1 block text-xs font-semibold text-dark-text">
              {isBn ? 'কোন ধরনের খাবার চান? (ঐচ্ছিক)' : 'Preferred Surplus Items (Optional)'}
            </label>
            <input
              id="req-note"
              type="text"
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
              }}
              placeholder={isBn ? 'যেমন: সন্ধ্যার পেস্ট্রি ও স্ন্যাকস' : 'e.g. Evening pastries & snacks'}
              className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
            />
          </div>

          <button
            type="submit"
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-primary-green px-5 text-sm font-semibold text-white transition hover:bg-primary-green/90"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>{isBn ? 'অনুরোধ জমা দিন' : 'Submit Store Request'}</span>
          </button>
        </form>

        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-6">
          <h2 className="text-lg font-bold text-dark-text">
            {isBn ? 'সম্প্রদায়ের জনপ্রিয় অনুরোধসমূহ' : 'Community Store Wishlist'}
          </h2>
          <p className="text-xs text-dark-text/70">
            {isBn
              ? 'আপনার পছন্দের দোকানের পাশে +১ ভোট দিন।'
              : 'Upvote restaurants you want onboarded in your neighborhood.'}
          </p>

          <div className="space-y-2.5">
            {requests.map((item) => (
              <article
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-soft-bg p-3.5"
              >
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 truncate text-sm font-bold text-dark-text">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-fresh-green" aria-hidden="true" />
                    <span className="truncate">{item.restaurantName}</span>
                  </p>
                  <p className="text-xs text-dark-text/70">
                    {translateArea(item.area, lang)}
                    {item.note ? ` • ${item.note}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    handleVote(item.id);
                  }}
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-fresh-green/30 bg-white px-3 text-xs font-bold text-primary-green transition hover:bg-fresh-green hover:text-white"
                >
                  <span>+১</span>
                  <span>({formatDigits(item.votes, lang)})</span>
                </button>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
