import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Edit3,
  HeartHandshake,
  Package,
  Plus,
  QrCode,
  Search,
  TimerReset,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useNow } from '../../hooks/useNow';
import { ApiServiceError } from '../../services/api';
import { isMockMode } from '../../services/auth';
import {
  addRestaurantFood,
  createRestaurantDonation,
  deleteRestaurantFood,
  getRestaurantDonations,
  getRestaurantFoods,
  getRestaurantOrders,
  getRestaurantStats,
  updateRestaurantFood,
  verifyPickupCode,
} from '../../services/restaurant';
import {
  Area,
  AREAS,
  CATEGORIES,
  Donation,
  FoodCategory,
  FoodItem,
  Order,
  RestaurantStats,
} from '../../types';
import { getFoodTitle } from '../../utils/dishLocalization';
import { formatBDT, formatDhakaDateTime } from '../../utils/format';
import { formatDigits, toAsciiDigits, translateArea, translateCategory } from '../../utils/i18n';
import { calculateDynamicPrice, getPriceSchedule } from '../../utils/pricing';
import { validateFoodFields } from '../../utils/validation';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { CountdownTimer } from '../../components/CountdownTimer';
import { DiscountBadge } from '../../components/DiscountBadge';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import { Modal } from '../../components/Modal';
import { StatusBadge } from '../../components/StatusBadge';

function toLocalInputValue(iso?: string): string {
  const date = iso ? new Date(iso) : new Date(Date.now() + 2 * 60 * 60 * 1000);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function RestaurantDashboard() {
  const { user } = useAuth();
  const { lang, isBn } = useLanguage();
  const nowMs = useNow(1000);
  const mockEnabled = isMockMode();
  const isVerified = Boolean(user?.verified);

  const [activeTab, setActiveTab] = useState<'listings' | 'orders' | 'donations'>('listings');
  const [listingSearch, setListingSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'ALL' | Order['status']>('ALL');
  const [stats, setStats] = useState<RestaurantStats | null>(null);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [pickupCodeInput, setPickupCodeInput] = useState('');
  const [isVerifyingCode, setIsVerifyingCode] = useState(false);
  const [verifyFeedback, setVerifyFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [foodModalOpen, setFoodModalOpen] = useState(false);
  const [editingFood, setEditingFood] = useState<FoodItem | null>(null);
  const [foodName, setFoodName] = useState('');
  const [foodCategory, setFoodCategory] = useState<FoodCategory>(CATEGORIES[0]);
  const [foodDescription, setFoodDescription] = useState('');
  const [originalPriceStr, setOriginalPriceStr] = useState('300');
  const [minPriceStr, setMinPriceStr] = useState('140');
  const [foodQtyStr, setFoodQtyStr] = useState('5');
  const [closingTimeInput, setClosingTimeInput] = useState(() => toLocalInputValue());
  const [foodArea, setFoodArea] = useState<Area>(user?.area ?? AREAS[0]);
  const [imageUrl, setImageUrl] = useState('');
  const [foodErrors, setFoodErrors] = useState<Record<string, string>>({});
  const [isSavingFood, setIsSavingFood] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<FoodItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [donationModalOpen, setDonationModalOpen] = useState(false);
  const [donationFoodId, setDonationFoodId] = useState('');
  const [donationQtyStr, setDonationQtyStr] = useState('1');
  const [safeUntilInput, setSafeUntilInput] = useState(() =>
    toLocalInputValue(new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString())
  );
  const [donationError, setDonationError] = useState<string | null>(null);
  const [isCreatingDonation, setIsCreatingDonation] = useState(false);
  const [isBulkExtending, setIsBulkExtending] = useState(false);

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [s, f, o, d] = await Promise.all([
        getRestaurantStats(),
        getRestaurantFoods(),
        getRestaurantOrders(),
        getRestaurantDonations(),
      ]);
      setStats(s);
      setFoods(f);
      setOrders(o);
      setDonations(d);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load restaurant dashboard.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const openAddModal = () => {
    setEditingFood(null);
    setFoodName('');
    setFoodCategory(CATEGORIES[0]);
    setFoodDescription('');
    setOriginalPriceStr('300');
    setMinPriceStr('140');
    setFoodQtyStr('5');
    setClosingTimeInput(toLocalInputValue());
    setFoodArea(user?.area ?? AREAS[0]);
    setImageUrl('');
    setFoodErrors({});
    setFoodModalOpen(true);
  };

  const openEditModal = (food: FoodItem) => {
    setEditingFood(food);
    setFoodName(food.name);
    setFoodCategory(food.category);
    setFoodDescription(food.description);
    setOriginalPriceStr(String(food.originalPrice));
    setMinPriceStr(String(food.minPrice));
    setFoodQtyStr(String(food.quantity));
    setClosingTimeInput(toLocalInputValue(food.closingTime));
    setFoodArea(food.area);
    setImageUrl(food.imageUrl);
    setFoodErrors({});
    setFoodModalOpen(true);
  };

  const openCloneModal = (food: FoodItem) => {
    setEditingFood(null);
    setFoodName(food.name);
    setFoodCategory(food.category);
    setFoodDescription(food.description);
    setOriginalPriceStr(String(food.originalPrice));
    setMinPriceStr(String(food.minPrice));
    setFoodQtyStr(String(Math.max(1, food.quantity || 5)));
    setClosingTimeInput(toLocalInputValue());
    setFoodArea(food.area);
    setImageUrl(food.imageUrl);
    setFoodErrors({});
    setFoodModalOpen(true);
  };

  const handleSaveFood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingFood) return;

    const originalPrice = Number(originalPriceStr);
    const minPrice = Number(minPriceStr);
    const quantity = Number.parseInt(foodQtyStr, 10);
    const closingIso = closingTimeInput ? new Date(closingTimeInput).toISOString() : '';

    const errs = validateFoodFields({
      name: foodName,
      originalPrice,
      minPrice,
      quantity,
      closingTime: closingIso,
    });
    setFoodErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setIsSavingFood(true);
    try {
      const payload = {
        name: foodName.trim(),
        category: foodCategory,
        description: foodDescription.trim(),
        originalPrice,
        minPrice,
        quantity,
        closingTime: closingIso,
        area: foodArea,
        imageUrl: imageUrl.trim(),
      };
      if (editingFood) {
        await updateRestaurantFood(editingFood.id, payload);
        toast.success(isBn ? 'খাবারের তথ্য আপডেট হয়েছে।' : 'Listing updated.');
      } else {
        await addRestaurantFood(payload);
        toast.success(isBn ? 'নতুন খাবার প্রকাশিত হয়েছে!' : 'Listing published!');
      }
      setFoodModalOpen(false);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof ApiServiceError ? err.message : 'Unable to save listing.');
    } finally {
      setIsSavingFood(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    try {
      await deleteRestaurantFood(deleteTarget.id);
      toast.success(isBn ? 'খাবার মুছে ফেলা হয়েছে।' : 'Listing deleted.');
      setDeleteTarget(null);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof ApiServiceError ? err.message : 'Cannot delete listing.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleVerifyPickup = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = toAsciiDigits(pickupCodeInput).trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(clean)) {
      setVerifyFeedback({
        type: 'error',
        message: isBn ? 'সঠিক ৬ অক্ষরের পিকআপ কোড দিন।' : 'Enter a valid 6-character pickup code.',
      });
      return;
    }

    setIsVerifyingCode(true);
    setVerifyFeedback(null);
    try {
      const completed = await verifyPickupCode(clean);
      setPickupCodeInput('');
      setVerifyFeedback({
        type: 'success',
        message: isBn
          ? `${completed.customerName}-এর অর্ডার সম্পন্ন হয়েছে (${formatDigits(completed.quantity, lang)} × ${completed.foodName}, ${formatBDT(completed.totalPrice, lang)})।`
          : `Completed order for ${completed.customerName} (${String(completed.quantity)} × ${completed.foodName}, ${formatBDT(completed.totalPrice)}).`,
      });
      toast.success(
        isBn ? 'পিকআপ যাচাই ও অর্ডার সম্পন্ন হয়েছে!' : 'Pickup verified & order completed!'
      );
      await loadAll();
    } catch (err) {
      const msg = err instanceof ApiServiceError ? err.message : 'Pickup code verification failed.';
      setVerifyFeedback({ type: 'error', message: msg });
      toast.error(msg);
    } finally {
      setIsVerifyingCode(false);
    }
  };

  const openDonationModal = (food?: FoodItem) => {
    const availableFoods = foods.filter((f) => f.quantity > 0);
    const chosen = food ?? (availableFoods.length > 0 ? availableFoods[0] : undefined);
    setDonationFoodId(chosen?.id ?? '');
    setDonationQtyStr('1');
    setSafeUntilInput(toLocalInputValue(new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString()));
    setDonationError(null);
    setDonationModalOpen(true);
  };

  const handleCreateDonation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCreatingDonation) return;

    const selectedFood = foods.find((f) => f.id === donationFoodId);
    const qty = Number.parseInt(donationQtyStr, 10);
    const safeIso = safeUntilInput ? new Date(safeUntilInput).toISOString() : '';

    if (!selectedFood) {
      setDonationError(isBn ? 'স্টক আছে এমন খাবার বেছে নিন।' : 'Select a food listing with remaining stock.');
      return;
    }
    if (!Number.isInteger(qty) || qty < 1 || qty > selectedFood.quantity) {
      setDonationError(
        isBn
          ? `পরিমাণ ১ থেকে ${formatDigits(selectedFood.quantity, lang)}-এর মধ্যে হতে হবে।`
          : `Quantity must be between 1 and ${String(selectedFood.quantity)}.`
      );
      return;
    }
    const safeMs = new Date(safeIso).getTime();
    if (Number.isNaN(safeMs) || safeMs <= Date.now()) {
      setDonationError(
        isBn ? 'নিরাপদ খাওয়ার শেষ সময় ভবিষ্যতের হতে হবে।' : 'Safe until time must be in the future.'
      );
      return;
    }

    setIsCreatingDonation(true);
    setDonationError(null);
    try {
      await createRestaurantDonation({
        foodId: selectedFood.id,
        quantity: qty,
        safeUntil: safeIso,
      });
      toast.success(
        isBn ? 'এলাকার এনজিওগুলোর জন্য অনুদান অফার তৈরি হয়েছে!' : 'Donation offer created for local NGOs!'
      );
      setDonationModalOpen(false);
      setActiveTab('donations');
      await loadAll();
    } catch (err) {
      const msg = err instanceof ApiServiceError ? err.message : 'Unable to create donation.';
      setDonationError(msg);
      toast.error(msg);
    } finally {
      setIsCreatingDonation(false);
    }
  };

  const previewPricing = calculateDynamicPrice(
    Number(originalPriceStr) || 0,
    Number(minPriceStr) || 0,
    closingTimeInput ? new Date(closingTimeInput).toISOString() : new Date().toISOString(),
    nowMs
  );

  const donatableFoods = foods.filter((f) => f.quantity > 0);

  const handleBulkExtendClosing = async () => {
    if (!isVerified || isBulkExtending || donatableFoods.length === 0) return;
    setIsBulkExtending(true);
    try {
      await Promise.all(
        donatableFoods.map((food) => {
          const baseMs = Math.max(Date.now(), new Date(food.closingTime).getTime());
          const extendedIso = new Date(baseMs + 30 * 60 * 1000).toISOString();
          return updateRestaurantFood(food.id, {
            name: food.name,
            category: food.category,
            description: food.description,
            originalPrice: food.originalPrice,
            minPrice: food.minPrice,
            quantity: food.quantity,
            closingTime: extendedIso,
            area: food.area,
            imageUrl: food.imageUrl,
          });
        })
      );
      toast.success(
        isBn
          ? `${formatDigits(donatableFoods.length, lang)}টি সক্রিয় খাবারের সময় +৩০ মিনিট বাড়ানো হয়েছে!`
          : `Extended closing time by +30 min for ${String(donatableFoods.length)} active meals!`
      );
      await loadAll();
    } catch (err) {
      toast.error(err instanceof ApiServiceError ? err.message : 'Unable to extend closing times.');
    } finally {
      setIsBulkExtending(false);
    }
  };

  const handleExportCsv = () => {
    const escapeCell = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
    const rows: string[] = [
      ['Type', 'Item', 'Category', 'Area', 'Quantity', 'Price_BDT', 'Status', 'Timestamp']
        .map(escapeCell)
        .join(','),
    ];
    for (const f of foods) {
      rows.push(
        [
          'Listing',
          f.name,
          f.category,
          f.area,
          f.quantity,
          f.currentPrice,
          f.quantity > 0 ? 'ACTIVE' : 'SOLD_OUT',
          f.closingTime,
        ]
          .map(escapeCell)
          .join(',')
      );
    }
    for (const o of orders) {
      rows.push(
        ['Order', o.foodName, '-', o.area, o.quantity, o.totalPrice, o.status, o.createdAt]
          .map(escapeCell)
          .join(',')
      );
    }
    for (const d of donations) {
      rows.push(
        ['Donation', d.foodName, '-', d.area, d.quantity, 0, d.status, d.createdAt]
          .map(escapeCell)
          .join(',')
      );
    }

    const csvBlob = new Blob([`\uFEFF${rows.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(csvBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ecobite-restaurant-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(isBn ? 'CSV রিপোর্ট ডাউনলোড হয়েছে।' : 'CSV report downloaded.');
  };

  const filteredFoods = listingSearch.trim()
    ? foods.filter(
        (f) =>
          f.name.toLowerCase().includes(listingSearch.trim().toLowerCase()) ||
          f.category.toLowerCase().includes(listingSearch.trim().toLowerCase())
      )
    : foods;
  const filteredOrders =
    orderStatusFilter === 'ALL'
      ? orders
      : orders.filter((o) => o.status === orderStatusFilter);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      {/* Pending Verification Banner */}
      {!isVerified && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-discount-gold bg-discount-gold/25 px-5 py-4 text-dark-text"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-dark-text" aria-hidden="true" />
          <div>
            <p className="text-sm font-bold">
              {isBn ? 'অ্যাডমিন অনুমোদনের অপেক্ষায়' : 'Pending Admin Verification'}
            </p>
            <p className="text-sm text-dark-text/85">
              {isBn
                ? 'আপনার রেস্তোরাঁ অ্যাকাউন্ট এখনো অনুমোদনের অপেক্ষায় আছে। যাচাই সম্পন্ন না হওয়া পর্যন্ত নতুন খাবার প্রকাশ বা এনজিও অনুদান তৈরি বন্ধ থাকবে।'
                : 'Your restaurant account is awaiting approval. Publishing new food listings and creating NGO donations are disabled until an EcoBite admin verifies your account.'}
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-dark-text">
              {isBn ? 'রেস্তোরাঁ ড্যাশবোর্ড' : 'Restaurant Dashboard'}
            </h1>
            <StatusBadge status={isVerified ? 'VERIFIED' : 'UNVERIFIED'} />
          </div>
          <p className="text-sm text-dark-text/75">
            {user?.name} • {user ? translateArea(user.area, lang) : ''}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-dark-text transition hover:bg-soft-bg sm:text-sm"
          >
            <Download className="h-4 w-4 text-primary-green" aria-hidden="true" />
            <span>{isBn ? 'CSV ডাউনলোড' : 'Export CSV'}</span>
          </button>
          <button
            type="button"
            disabled={!isVerified || donatableFoods.length === 0 || isBulkExtending}
            onClick={() => {
              void handleBulkExtendClosing();
            }}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-fresh-green/40 bg-fresh-green/10 px-3.5 py-2 text-xs font-semibold text-primary-green transition hover:bg-fresh-green/20 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
          >
            <TimerReset className="h-4 w-4" aria-hidden="true" />
            <span>
              {isBulkExtending
                ? isBn
                  ? 'বাড়ানো হচ্ছে...'
                  : 'Extending...'
                : isBn
                  ? 'সময় +৩০ মি. বাড়ান'
                  : 'Extend All +30m'}
            </span>
          </button>
          <button
            type="button"
            disabled={!isVerified || donatableFoods.length === 0}
            onClick={() => {
              openDonationModal();
            }}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-dark-text transition hover:bg-soft-bg disabled:cursor-not-allowed disabled:opacity-50"
          >
            <HeartHandshake className="h-4 w-4 text-fresh-green" aria-hidden="true" />
            <span>{isBn ? 'অনুদান তৈরি করুন' : 'Create Donation'}</span>
          </button>
          <button
            type="button"
            disabled={!isVerified}
            onClick={openAddModal}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-primary-green px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-green/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{isBn ? 'নতুন খাবার যোগ করুন' : 'Add Listing'}</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <LoadingSkeleton key={n} variant="card" />
          ))}
        </div>
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => {
            void loadAll();
          }}
        />
      ) : (
        <>
          <section aria-label="Restaurant KPIs" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold text-dark-text/65">
                {isBn ? 'মোট অর্ডার' : 'Total Orders'}
              </p>
              <p className="mt-1 text-2xl font-bold text-dark-text">
                {formatDigits(stats?.totalOrders ?? 0, lang)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold text-dark-text/65">
                {isBn ? 'সক্রিয় তালিকা' : 'Active Listings'}
              </p>
              <p className="mt-1 text-2xl font-bold text-fresh-green">
                {formatDigits(stats?.activeListings ?? 0, lang)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold text-dark-text/65">
                {isBn ? 'সম্পন্ন বিক্রি আয়' : 'Completed Revenue'}
              </p>
              <p className="mt-1 text-2xl font-bold text-primary-green">
                {formatBDT(stats?.revenue ?? 0, lang)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold text-dark-text/65">
                {isBn ? 'বাঁচানো খাবার' : 'Meals Saved'}
              </p>
              <p className="mt-1 text-2xl font-bold text-dark-text">
                {formatDigits(stats?.mealsSaved ?? 0, lang)}
              </p>
            </div>
          </section>

          {/* Verify Pickup Code Card */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1">
                <h2 className="flex items-center gap-2 text-lg font-bold text-dark-text">
                  <QrCode className="h-5 w-5 text-fresh-green" aria-hidden="true" />
                  {isBn ? 'ক্রেতার পিকআপ কোড যাচাই করুন' : 'Verify Customer Pickup Code'}
                </h2>
                <p className="text-sm text-dark-text/70">
                  {isBn
                    ? 'কাউন্টারে নগদ বুঝে নিয়ে ক্রেতার দেওয়া ৬ সংখ্যার কোডটি লিখে অর্ডার সম্পন্ন করুন।'
                    : "Enter the customer's 6-digit code at counter handoff to collect cash and complete the order."}
                </p>
              </div>
              <form
                onSubmit={(e) => {
                  void handleVerifyPickup(e);
                }}
                className="flex flex-col gap-2 sm:flex-row"
              >
                <label htmlFor="pickup-verify-input" className="sr-only">
                  {isBn ? '৬ সংখ্যার পিকআপ কোড' : '6-digit pickup code'}
                </label>
                <input
                  id="pickup-verify-input"
                  type="text"
                  maxLength={6}
                  value={pickupCodeInput}
                  onChange={(e) => {
                    setPickupCodeInput(
                      toAsciiDigits(e.target.value)
                        .toUpperCase()
                        .replace(/[^A-Z0-9]/g, '')
                        .slice(0, 6)
                    );
                  }}
                  placeholder={isBn ? '৬ অক্ষরের কোড' : '6-char code'}
                  className="h-11 w-full rounded-lg border border-slate-200 bg-soft-bg px-4 text-center font-mono text-lg font-bold tracking-[0.2em] text-dark-text uppercase sm:w-48"
                />
                <button
                  type="submit"
                  disabled={isVerifyingCode}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-primary-green px-5 py-2 text-sm font-semibold text-white transition hover:bg-primary-green/90 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isVerifyingCode
                      ? isBn
                        ? 'যাচাই হচ্ছে...'
                        : 'Verifying...'
                      : isBn
                        ? 'কোড যাচাই করুন'
                        : 'Verify Pickup Code'}
                  </span>
                </button>
              </form>
            </div>
            {verifyFeedback && (
              <div
                role="alert"
                className={`mt-4 rounded-xl border px-4 py-3 text-sm font-semibold ${
                  verifyFeedback.type === 'success'
                    ? 'border-fresh-green/40 bg-fresh-green/10 text-primary-green'
                    : 'border-red-200 bg-red-50 text-red-700'
                }`}
              >
                {verifyFeedback.message}
              </div>
            )}
          </section>

          {/* Visual Waste & Sales SVG Analytics */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-bold text-dark-text">
                  <BarChart3 className="h-5 w-5 text-fresh-green" aria-hidden="true" />
                  {isBn ? 'বিক্রি ও বর্জ্য সাশ্রয় বিশ্লেষণ' : 'Waste & Sales Analytics'}
                </h2>
                <p className="text-xs text-dark-text/70">
                  {isBn
                    ? 'ক্যাটাগরি অনুযায়ী সক্রিয় স্টক ও খাদ্য উদ্ধারের অনুপাত'
                    : 'Live unit breakdown by category and meal rescue outcome split'}
                </p>
              </div>
            </div>

            {(() => {
              const soldUnits = orders
                .filter((o) => o.status === 'COMPLETED' || o.status === 'CONFIRMED')
                .reduce((sum, o) => sum + o.quantity, 0);
              const donatedUnits = donations.reduce((sum, d) => sum + d.quantity, 0);
              const activeUnits = foods.reduce((sum, f) => sum + f.quantity, 0);
              const totalFlow = Math.max(1, soldUnits + donatedUnits + activeUnits);
              const soldPct = Math.round((soldUnits / totalFlow) * 100);
              const donatedPct = Math.round((donatedUnits / totalFlow) * 100);
              const activePct = Math.max(0, 100 - soldPct - donatedPct);

              const catTotals = CATEGORIES.map((cat) => {
                const units = foods
                  .filter((f) => f.category === cat)
                  .reduce((sum, f) => sum + f.quantity, 0);
                return { category: cat, units };
              });
              const maxCatUnits = Math.max(1, ...catTotals.map((c) => c.units));

              return (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  {/* Category SVG Bar Chart */}
                  <div className="space-y-2.5">
                    <p className="text-xs font-bold uppercase tracking-wide text-dark-text/70">
                      {isBn ? 'ক্যাটাগরি অনুযায়ী অবশিষ্ট ইউনিট' : 'Active Units by Category'}
                    </p>
                    <div className="space-y-2">
                      {catTotals.map((row) => {
                        const widthPct = Math.round((row.units / maxCatUnits) * 100);
                        return (
                          <div key={row.category} className="space-y-1">
                            <div className="flex justify-between text-xs font-medium text-dark-text">
                              <span>{translateCategory(row.category, lang)}</span>
                              <span className="font-bold text-primary-green">
                                {formatDigits(row.units, lang)}
                              </span>
                            </div>
                            <svg
                              viewBox="0 0 100 6"
                              preserveAspectRatio="none"
                              className="h-2.5 w-full overflow-hidden rounded-full bg-soft-bg"
                              role="img"
                              aria-label={`${translateCategory(row.category, lang)}: ${String(row.units)}`}
                            >
                              <rect x="0" y="0" width="100" height="6" rx="3" fill="#EFF4F1" />
                              <rect
                                x="0"
                                y="0"
                                width={String(widthPct)}
                                height="6"
                                rx="3"
                                fill="#16A36A"
                              />
                            </svg>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Outcome Split Bar */}
                  <div className="flex flex-col justify-between space-y-4 rounded-xl border border-slate-100 bg-soft-bg/70 p-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-dark-text/70">
                        {isBn ? 'উদ্বৃত্ত খাবারের পরিণতি অনুপাত' : 'Surplus Outcome Distribution'}
                      </p>
                      <svg
                        viewBox="0 0 100 10"
                        preserveAspectRatio="none"
                        className="mt-3 h-4 w-full overflow-hidden rounded-full"
                        role="img"
                        aria-label={isBn ? 'বিক্রিত, দান ও সক্রিয় স্টক অনুপাত' : 'Sold, donated, and active ratio'}
                      >
                        <rect x="0" y="0" width={String(soldPct)} height="10" fill="#123C2B" />
                        <rect
                          x={String(soldPct)}
                          y="0"
                          width={String(donatedPct)}
                          height="10"
                          fill="#F2AE38"
                        />
                        <rect
                          x={String(soldPct + donatedPct)}
                          y="0"
                          width={String(activePct)}
                          height="10"
                          fill="#16A36A"
                        />
                      </svg>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center text-xs">
                      <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                        <p className="font-bold text-primary-green">
                          {formatDigits(soldUnits, lang)} ({formatDigits(soldPct, lang)}%)
                        </p>
                        <p className="mt-0.5 text-[11px] text-dark-text/70">
                          {isBn ? 'বিক্রিত/বুকড' : 'Reserved/Sold'}
                        </p>
                      </div>
                      <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                        <p className="font-bold text-dark-text">
                          {formatDigits(donatedUnits, lang)} ({formatDigits(donatedPct, lang)}%)
                        </p>
                        <p className="mt-0.5 text-[11px] text-dark-text/70">
                          {isBn ? 'এনজিও দান' : 'Donated'}
                        </p>
                      </div>
                      <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                        <p className="font-bold text-fresh-green">
                          {formatDigits(activeUnits, lang)} ({formatDigits(activePct, lang)}%)
                        </p>
                        <p className="mt-0.5 text-[11px] text-dark-text/70">
                          {isBn ? 'সক্রিয় স্টক' : 'Active Stock'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </section>

          {/* Tabs */}
          <div
            role="tablist"
            aria-label="Restaurant sections"
            className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1 shadow-xs"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'listings'}
              onClick={() => {
                setActiveTab('listings');
              }}
              className={`min-h-[40px] rounded-lg px-4 text-sm font-semibold transition ${
                activeTab === 'listings'
                  ? 'bg-primary-green text-white'
                  : 'text-dark-text/75 hover:bg-soft-bg'
              }`}
            >
              {isBn
                ? `খাবারের তালিকা (${formatDigits(foods.length, lang)})`
                : `Listings (${String(foods.length)})`}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'orders'}
              onClick={() => {
                setActiveTab('orders');
              }}
              className={`min-h-[40px] rounded-lg px-4 text-sm font-semibold transition ${
                activeTab === 'orders'
                  ? 'bg-primary-green text-white'
                  : 'text-dark-text/75 hover:bg-soft-bg'
              }`}
            >
              {isBn
                ? `প্রাপ্ত অর্ডার (${formatDigits(orders.length, lang)})`
                : `Received Orders (${String(orders.length)})`}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'donations'}
              onClick={() => {
                setActiveTab('donations');
              }}
              className={`min-h-[40px] rounded-lg px-4 text-sm font-semibold transition ${
                activeTab === 'donations'
                  ? 'bg-primary-green text-white'
                  : 'text-dark-text/75 hover:bg-soft-bg'
              }`}
            >
              {isBn
                ? `অনুদান (${formatDigits(donations.length, lang)})`
                : `Donations (${String(donations.length)})`}
            </button>
          </div>

          {/* Listings Tab */}
          {activeTab === 'listings' && (
            <div className="space-y-4">
              {foods.length > 0 && (
                <div className="relative max-w-sm">
                  <label htmlFor="rest-listing-search" className="sr-only">
                    {isBn ? 'খাবার খুঁজুন' : 'Search your listings'}
                  </label>
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-dark-text/50"
                    aria-hidden="true"
                  />
                  <input
                    id="rest-listing-search"
                    type="search"
                    value={listingSearch}
                    onChange={(e) => {
                      setListingSearch(e.target.value);
                    }}
                    placeholder={isBn ? 'আপনার তালিকা খুঁজুন...' : 'Filter your listings...'}
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-9 text-sm text-dark-text"
                  />
                </div>
              )}

              {filteredFoods.length === 0 ? (
                <EmptyState
                  title={
                    foods.length === 0
                      ? isBn
                        ? 'এখনো কোনো খাবার নেই'
                        : 'No listings yet'
                      : isBn
                        ? 'কোনো খাবার মেলেনি'
                        : 'No matching listings'
                  }
                  description={
                    foods.length === 0
                      ? isBn
                        ? 'আপনার দোকানের উদ্বৃত্ত খাবার যোগ করে বিক্রি শুরু করুন।'
                        : 'Publish your first surplus meal to start recovering closing-time inventory.'
                      : isBn
                        ? 'সার্চ টেক্সট পরিবর্তন করে আবার চেষ্টা করুন।'
                        : 'Try clearing your search filter.'
                  }
                  actionLabel={
                    foods.length === 0 && isVerified
                      ? isBn
                        ? 'নতুন খাবার যোগ করুন'
                        : 'Add Listing'
                      : undefined
                  }
                  onAction={foods.length === 0 && isVerified ? openAddModal : undefined}
                />
              ) : (
                <>
                  {/* Mobile Cards */}
                  <div className="space-y-3 md:hidden">
                    {filteredFoods.map((food) => {
                      const priced = mockEnabled
                        ? calculateDynamicPrice(
                            food.originalPrice,
                            food.minPrice,
                            food.closingTime,
                            nowMs
                          )
                        : {
                            currentPrice: food.currentPrice,
                            actualDiscountPercent: food.discountPercent,
                          };
                      return (
                        <article
                          key={food.id}
                          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="text-base font-bold text-dark-text">{food.name}</h3>
                              <p className="text-xs text-dark-text/70">
                                {translateCategory(food.category, lang)} •{' '}
                                {translateArea(food.area, lang)}
                              </p>
                            </div>
                            <DiscountBadge discountPercent={priced.actualDiscountPercent} />
                          </div>
                          <div className="grid grid-cols-3 gap-2 rounded-lg bg-soft-bg p-2.5 text-xs">
                            <div>
                              <span className="block text-dark-text/60">
                                {isBn ? 'মূল দাম' : 'Original'}
                              </span>
                              <strong>{formatBDT(food.originalPrice, lang)}</strong>
                            </div>
                            <div>
                              <span className="block text-dark-text/60">
                                {isBn ? 'বর্তমান' : 'Current'}
                              </span>
                              <strong className="text-primary-green">
                                {formatBDT(priced.currentPrice, lang)}
                              </strong>
                            </div>
                            <div>
                              <span className="block text-dark-text/60">
                                {isBn ? 'সর্বনিম্ন' : 'Minimum'}
                              </span>
                              <strong>{formatBDT(food.minPrice, lang)}</strong>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="inline-flex items-center gap-1 font-semibold">
                              <Package className="h-3.5 w-3.5 text-primary-green" aria-hidden="true" />
                              {isBn ? 'বাকি: ' : 'Stock: '}
                              {formatDigits(food.quantity, lang)}
                            </span>
                            <CountdownTimer closingTime={food.closingTime} nowMs={nowMs} />
                          </div>
                          <div className="flex flex-wrap gap-2 pt-1">
                            <button
                              type="button"
                              disabled={!isVerified}
                              onClick={() => {
                                openCloneModal(food);
                              }}
                              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-primary-green disabled:opacity-40"
                            >
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              {isBn ? 'আবার যোগ করুন' : 'Clone'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                openEditModal(food);
                              }}
                              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-dark-text"
                            >
                              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                              {isBn ? 'সম্পাদনা' : 'Edit'}
                            </button>
                            <button
                              type="button"
                              disabled={!isVerified || food.quantity <= 0}
                              onClick={() => {
                                openDonationModal(food);
                              }}
                              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-fresh-green/40 bg-fresh-green/10 px-3 text-xs font-semibold text-primary-green disabled:opacity-40"
                            >
                              <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
                              {isBn ? 'দান করুন' : 'Donate'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteTarget(food);
                              }}
                              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              {isBn ? 'মুছুন' : 'Delete'}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 bg-soft-bg text-xs font-semibold uppercase tracking-wide text-dark-text/70">
                          <th className="p-3.5">{isBn ? 'খাবার' : 'Meal'}</th>
                          <th className="p-3.5">{isBn ? 'মূল দাম' : 'Original'}</th>
                          <th className="p-3.5">{isBn ? 'বর্তমান' : 'Current'}</th>
                          <th className="p-3.5">{isBn ? 'সর্বনিম্ন' : 'Minimum'}</th>
                          <th className="p-3.5">{isBn ? 'স্টক' : 'Stock'}</th>
                          <th className="p-3.5">{isBn ? 'বন্ধের সময়' : 'Closing'}</th>
                          <th className="p-3.5 text-right">{isBn ? 'পদক্ষেপ' : 'Actions'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredFoods.map((food) => {
                          const priced = mockEnabled
                            ? calculateDynamicPrice(
                                food.originalPrice,
                                food.minPrice,
                                food.closingTime,
                                nowMs
                              )
                            : {
                                currentPrice: food.currentPrice,
                                actualDiscountPercent: food.discountPercent,
                              };
                          return (
                            <tr key={food.id} className="hover:bg-soft-bg/60">
                              <td className="p-3.5">
                                <p className="font-semibold text-dark-text">
                                  {getFoodTitle(food, lang)}
                                </p>
                                <p className="text-xs text-dark-text/65">
                                  {translateCategory(food.category, lang)} •{' '}
                                  {translateArea(food.area, lang)}
                                </p>
                              </td>
                              <td className="p-3.5">{formatBDT(food.originalPrice, lang)}</td>
                              <td className="p-3.5">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-primary-green">
                                    {formatBDT(priced.currentPrice, lang)}
                                  </span>
                                  <DiscountBadge discountPercent={priced.actualDiscountPercent} />
                                </div>
                              </td>
                              <td className="p-3.5 text-dark-text/75">
                                {formatBDT(food.minPrice, lang)}
                              </td>
                              <td className="p-3.5 font-semibold">
                                {formatDigits(food.quantity, lang)}
                              </td>
                              <td className="p-3.5">
                                <div className="space-y-1">
                                  <CountdownTimer closingTime={food.closingTime} nowMs={nowMs} />
                                  <p className="text-[11px] text-dark-text/60">
                                    {formatDhakaDateTime(food.closingTime, lang)}
                                  </p>
                                </div>
                              </td>
                              <td className="p-3.5">
                                <div className="flex justify-end gap-2">
                                  <button
                                    type="button"
                                    disabled={!isVerified}
                                    onClick={() => {
                                      openCloneModal(food);
                                    }}
                                    title={isBn ? 'আবার যোগ করুন' : 'Clone listing'}
                                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-primary-green hover:bg-soft-bg disabled:opacity-40"
                                  >
                                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                    {isBn ? 'ক্লোন' : 'Clone'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      openEditModal(food);
                                    }}
                                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-dark-text hover:bg-soft-bg"
                                  >
                                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                                    {isBn ? 'সম্পাদনা' : 'Edit'}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={!isVerified || food.quantity <= 0}
                                    onClick={() => {
                                      openDonationModal(food);
                                    }}
                                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-fresh-green/40 bg-fresh-green/10 px-2.5 text-xs font-semibold text-primary-green disabled:opacity-40"
                                  >
                                    <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
                                    {isBn ? 'দান' : 'Donate'}
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={isBn ? `${food.name} মুছুন` : `Delete ${food.name}`}
                                    onClick={() => {
                                      setDeleteTarget(food);
                                    }}
                                    className="inline-flex min-h-[36px] items-center rounded-lg border border-red-200 bg-red-50 px-2.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Received Orders Tab */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              {orders.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {(['ALL', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'EXPIRED'] as const).map(
                    (st) => {
                      const orderStatusLabels: Record<
                        'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'EXPIRED',
                        { en: string; bn: string }
                      > = {
                        CONFIRMED: { en: 'Confirmed', bn: 'নিশ্চিত' },
                        COMPLETED: { en: 'Completed', bn: 'সম্পন্ন' },
                        CANCELLED: { en: 'Cancelled', bn: 'বাতিল' },
                        EXPIRED: { en: 'Expired', bn: 'মেয়াদ শেষ' },
                      };
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => {
                            setOrderStatusFilter(st);
                          }}
                          className={`min-h-[34px] rounded-full border px-3 text-xs font-semibold transition ${
                            orderStatusFilter === st
                              ? 'border-primary-green bg-primary-green text-white'
                              : 'border-slate-200 bg-white text-dark-text hover:border-fresh-green'
                          }`}
                        >
                          {st === 'ALL'
                            ? isBn
                              ? `সব (${formatDigits(orders.length, lang)})`
                              : `All (${String(orders.length)})`
                            : isBn
                              ? orderStatusLabels[st].bn
                              : orderStatusLabels[st].en}
                        </button>
                      );
                    }
                  )}
                </div>
              )}

              {filteredOrders.length === 0 ? (
                <EmptyState
                  title={
                    orders.length === 0
                      ? isBn
                        ? 'এখনো কোনো অর্ডার আসেনি'
                        : 'No orders received yet'
                      : isBn
                        ? 'কোনো অর্ডার মেলেনি'
                        : 'No matching orders'
                  }
                  description={
                    isBn
                      ? 'ক্রেতারা খাবার রিজার্ভ করলে এখানে অর্ডার তালিকা দেখা যাবে।'
                      : 'When customers reserve your surplus meals, their orders appear here.'
                  }
                />
              ) : (
                <div className="space-y-3">
                  {filteredOrders.map((order) => (
                    <article
                      key={order.id}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={order.status} />
                          <span className="text-xs text-dark-text/60">
                            {formatDhakaDateTime(order.createdAt, lang)}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-dark-text">
                          {order.foodName} ({formatDigits(order.quantity, lang)} ×{' '}
                          {formatBDT(order.unitPriceSnapshot, lang)})
                        </h3>
                        <p className="text-sm text-dark-text/75">
                          {isBn ? 'ক্রেতা: ' : 'Customer: '}
                          <strong>{order.customerName}</strong> • {isBn ? 'মোট: ' : 'Total: '}
                          <strong className="text-primary-green">
                            {formatBDT(order.totalPrice, lang)}
                          </strong>
                        </p>
                      </div>
                      <div className="text-xs font-medium text-dark-text/65">
                        {order.status === 'CONFIRMED'
                          ? isBn
                            ? 'কাউন্টারে পিকআপ কোড যাচাইয়ের অপেক্ষায়'
                            : 'Awaiting counter pickup verification'
                          : order.completedAt
                            ? isBn
                              ? `সম্পন্ন ${formatDhakaDateTime(order.completedAt, lang)}`
                              : `Completed ${formatDhakaDateTime(order.completedAt, lang)}`
                            : isBn
                              ? `শেষ সময় ${formatDhakaDateTime(order.closingTime, lang)}`
                              : `Closing ${formatDhakaDateTime(order.closingTime, lang)}`}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Donations Tab */}
          {activeTab === 'donations' &&
            (donations.length === 0 ? (
              <EmptyState
                title={isBn ? 'এখনো কোনো অনুদান তৈরি হয়নি' : 'No donations created yet'}
                description={
                  isBn
                    ? 'আপনার এলাকার যাচাইকৃত এনজিওগুলোতে অবিক্রীত খাবার দান করুন।'
                    : 'Donate unsold food portions to verified NGOs in your neighborhood.'
                }
                actionLabel={
                  isVerified && donatableFoods.length > 0
                    ? isBn
                      ? 'অনুদান তৈরি করুন'
                      : 'Create Donation'
                    : undefined
                }
                onAction={
                  isVerified && donatableFoods.length > 0
                    ? () => {
                        openDonationModal();
                      }
                    : undefined
                }
              />
            ) : (
              <div className="space-y-3">
                {donations.map((don) => (
                  <article
                    key={don.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={don.status} />
                        {don.status === 'PENDING' && (
                          <CountdownTimer
                            closingTime={don.safeUntil}
                            nowMs={nowMs}
                            prefix={isBn ? 'নিরাপদ সময়' : 'Safe until'}
                          />
                        )}
                      </div>
                      <h3 className="text-base font-bold text-dark-text">
                        {don.foodName} — {formatDigits(don.quantity, lang)}{' '}
                        {isBn ? 'টি অংশ' : 'portions'}
                      </h3>
                      <p className="text-sm text-dark-text/75">
                        {isBn ? 'এনজিও: ' : 'NGO: '}
                        {don.acceptedByNgoName ??
                          (isBn
                            ? `${translateArea(don.area, lang)} এলাকার যাচাইকৃত এনজিওদের জন্য উন্মুক্ত`
                            : `Open to verified NGOs in ${don.area}`)}
                      </p>
                      <p className="text-xs text-dark-text/60">
                        {isBn ? 'নিরাপদ খাওয়ার শেষ: ' : 'Safe until: '}
                        {formatDhakaDateTime(don.safeUntil, lang)}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            ))}
        </>
      )}

      {/* Add / Edit Food Modal */}
      <Modal
        isOpen={foodModalOpen}
        onClose={() => {
          setFoodModalOpen(false);
        }}
        title={
          editingFood
            ? isBn
              ? 'খাবার সম্পাদনা করুন'
              : 'Edit Surplus Listing'
            : isBn
              ? 'নতুন খাবার যোগ করুন'
              : 'Add Surplus Listing'
        }
        maxWidthClass="max-w-xl"
      >
        <form
          onSubmit={(e) => {
            void handleSaveFood(e);
          }}
          className="space-y-4"
          noValidate
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="rf-name" className="mb-1 block text-xs font-semibold text-dark-text">
                {isBn ? 'খাবারের নাম' : 'Food Name'}
              </label>
              <input
                id="rf-name"
                type="text"
                value={foodName}
                onChange={(e) => {
                  setFoodName(e.target.value);
                }}
                placeholder={isBn ? 'যেমন: চিকেন রোস্ট ও পোলাও' : 'e.g. Chicken Roast & Polao'}
                className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
              />
              {foodErrors.name && (
                <p className="mt-1 text-xs font-medium text-red-700">{foodErrors.name}</p>
              )}
            </div>
            <div>
              <label htmlFor="rf-cat" className="mb-1 block text-xs font-semibold text-dark-text">
                {isBn ? 'ক্যাটাগরি' : 'Category'}
              </label>
              <select
                id="rf-cat"
                value={foodCategory}
                onChange={(e) => {
                  setFoodCategory(e.target.value as FoodCategory);
                }}
                className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {translateCategory(c, lang)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="rf-desc" className="mb-1 block text-xs font-semibold text-dark-text">
              {isBn ? 'বিবরণ (ঐচ্ছিক)' : 'Description (Optional)'}
            </label>
            <textarea
              id="rf-desc"
              rows={2}
              value={foodDescription}
              onChange={(e) => {
                setFoodDescription(e.target.value);
              }}
              className="w-full rounded-lg border border-slate-200 p-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="rf-orig" className="mb-1 block text-xs font-semibold text-dark-text">
                {isBn ? 'মূল দাম (৳)' : 'Original Price (৳)'}
              </label>
              <input
                id="rf-orig"
                type="number"
                min={1}
                value={originalPriceStr}
                onChange={(e) => {
                  setOriginalPriceStr(e.target.value);
                }}
                className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
              />
              {foodErrors.originalPrice && (
                <p className="mt-1 text-xs font-medium text-red-700">{foodErrors.originalPrice}</p>
              )}
            </div>
            <div>
              <label htmlFor="rf-min" className="mb-1 block text-xs font-semibold text-dark-text">
                {isBn ? 'সর্বনিম্ন দাম (৳)' : 'Minimum Price (৳)'}
              </label>
              <input
                id="rf-min"
                type="number"
                min={1}
                value={minPriceStr}
                onChange={(e) => {
                  setMinPriceStr(e.target.value);
                }}
                className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
              />
              {foodErrors.minPrice && (
                <p className="mt-1 text-xs font-medium text-red-700">{foodErrors.minPrice}</p>
              )}
            </div>
            <div>
              <label htmlFor="rf-qty" className="mb-1 block text-xs font-semibold text-dark-text">
                {isBn ? 'পরিমাণ' : 'Quantity'}
              </label>
              <input
                id="rf-qty"
                type="number"
                min={1}
                value={foodQtyStr}
                onChange={(e) => {
                  setFoodQtyStr(e.target.value);
                }}
                className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
              />
              {foodErrors.quantity && (
                <p className="mt-1 text-xs font-medium text-red-700">{foodErrors.quantity}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="rf-area" className="mb-1 block text-xs font-semibold text-dark-text">
                {isBn ? 'এলাকা' : 'Area'}
              </label>
              <select
                id="rf-area"
                value={foodArea}
                onChange={(e) => {
                  setFoodArea(e.target.value as Area);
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
              <label htmlFor="rf-img" className="mb-1 block text-xs font-semibold text-dark-text">
                {isBn ? 'ছবির URL (ঐচ্ছিক)' : 'Image URL (Optional)'}
              </label>
              <input
                id="rf-img"
                type="url"
                value={imageUrl}
                onChange={(e) => {
                  setImageUrl(e.target.value);
                }}
                placeholder="https://..."
                className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="rf-close" className="text-xs font-semibold text-dark-text">
                {isBn ? 'বন্ধের সময়' : 'Closing Time'}
              </label>
              {mockEnabled && (
                <button
                  type="button"
                  onClick={() => {
                    setClosingTimeInput(
                      toLocalInputValue(new Date(Date.now() + 5 * 60 * 1000).toISOString())
                    );
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-discount-gold/30 px-2.5 py-0.5 text-[11px] font-bold text-dark-text hover:bg-discount-gold/50"
                >
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  {isBn ? 'ডেমো: +৫ মিনিট' : 'Demo Mode: +5 min closing'}
                </button>
              )}
            </div>
            <input
              id="rf-close"
              type="datetime-local"
              value={closingTimeInput}
              onChange={(e) => {
                setClosingTimeInput(e.target.value);
              }}
              className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
            />
            {foodErrors.closingTime && (
              <p className="mt-1 text-xs font-medium text-red-700">{foodErrors.closingTime}</p>
            )}
          </div>

          <div className="space-y-2.5 rounded-xl bg-soft-bg px-4 py-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-medium text-dark-text/80">
                <UtensilsCrossed className="h-4 w-4 text-primary-green" aria-hidden="true" />
                {isBn ? 'লাইভ ডায়নামিক দাম:' : 'Live Dynamic Price Preview:'}
              </span>
              <span className="font-bold text-primary-green">
                {formatBDT(previewPricing.currentPrice, lang)} (
                {formatDigits(previewPricing.actualDiscountPercent, lang)}% {isBn ? 'ছাড়' : 'OFF'})
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5 border-t border-slate-200/70 pt-2 text-center text-[11px]">
              {getPriceSchedule(Number(originalPriceStr) || 0, Number(minPriceStr) || 0)
                .filter((s) => s.discountPercent > 0)
                .map((step) => (
                  <div key={step.key} className="rounded-lg bg-white px-1.5 py-1">
                    <p className="font-semibold text-dark-text/65">
                      {formatDigits(step.discountPercent, lang)}%
                    </p>
                    <p className="font-bold text-primary-green">{formatBDT(step.price, lang)}</p>
                  </div>
                ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setFoodModalOpen(false);
              }}
              className="min-h-[42px] rounded-lg border border-slate-200 px-4 text-sm font-semibold text-dark-text"
            >
              {isBn ? 'বাতিল' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={isSavingFood}
              className="min-h-[42px] rounded-lg bg-primary-green px-5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {isSavingFood
                ? isBn
                  ? 'সংরক্ষণ হচ্ছে...'
                  : 'Saving...'
                : editingFood
                  ? isBn
                    ? 'আপডেট করুন'
                    : 'Save Changes'
                  : isBn
                    ? 'প্রকাশ করুন'
                    : 'Publish Listing'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Listing Confirm */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => {
          setDeleteTarget(null);
        }}
        onConfirm={() => {
          void handleDeleteConfirm();
        }}
        isSubmitting={isDeleting}
        tone="danger"
        title={isBn ? 'তালিকা মুছে ফেলবেন?' : 'Delete Listing?'}
        description={
          deleteTarget ? (
            <p>
              {isBn ? (
                <>
                  <strong>{deleteTarget.name}</strong> মুছে ফেলবেন? সক্রিয় নিশ্চিত অর্ডার থাকলে
                  তালিকা মুছে ফেলা যাবে না।
                </>
              ) : (
                <>
                  Delete <strong>{deleteTarget.name}</strong>? Listings with active confirmed orders
                  cannot be deleted.
                </>
              )}
            </p>
          ) : null
        }
        confirmLabel={isBn ? 'মুছে ফেলুন' : 'Delete Listing'}
      />

      {/* Create Donation Modal */}
      <Modal
        isOpen={donationModalOpen}
        onClose={() => {
          setDonationModalOpen(false);
        }}
        title={isBn ? 'এনজিও অনুদান অফার তৈরি করুন' : 'Create NGO Donation Offer'}
        maxWidthClass="max-w-md"
      >
        <form
          onSubmit={(e) => {
            void handleCreateDonation(e);
          }}
          className="space-y-4"
        >
          {donationError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"
            >
              {donationError}
            </div>
          )}

          <div>
            <label htmlFor="don-food" className="mb-1 block text-xs font-semibold text-dark-text">
              {isBn ? 'খাবারের তালিকা' : 'Food Listing'}
            </label>
            <select
              id="don-food"
              value={donationFoodId}
              onChange={(e) => {
                setDonationFoodId(e.target.value);
              }}
              className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
            >
              {donatableFoods.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({formatDigits(f.quantity, lang)} {isBn ? 'বাকি' : 'in stock'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="don-qty" className="mb-1 block text-xs font-semibold text-dark-text">
              {isBn ? 'দানের পরিমাণ' : 'Quantity to Donate'}
            </label>
            <input
              id="don-qty"
              type="number"
              min={1}
              value={donationQtyStr}
              onChange={(e) => {
                setDonationQtyStr(e.target.value);
              }}
              className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
            />
          </div>

          <div>
            <label htmlFor="don-safe" className="mb-1 block text-xs font-semibold text-dark-text">
              {isBn ? 'নিরাপদ খাওয়ার শেষ সময়' : 'Safe Until'}
            </label>
            <input
              id="don-safe"
              type="datetime-local"
              value={safeUntilInput}
              onChange={(e) => {
                setSafeUntilInput(e.target.value);
              }}
              className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
            />
          </div>

          <p className="text-xs text-dark-text/70">
            {isBn
              ? `দান করা পরিমাণ সাথে সাথে মার্কেটপ্লেস স্টক থেকে বাদ যাবে এবং ${user ? translateArea(user.area, lang) : ''} এলাকার যাচাইকৃত এনজিওদের কাছে যাবে।`
              : `Donated portions are immediately deducted from your marketplace stock and offered to verified NGOs in ${user?.area ?? ''}.`}
          </p>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setDonationModalOpen(false);
              }}
              className="min-h-[42px] rounded-lg border border-slate-200 px-4 text-sm font-semibold text-dark-text"
            >
              {isBn ? 'বাতিল' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={isCreatingDonation}
              className="min-h-[42px] rounded-lg bg-primary-green px-5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {isCreatingDonation
                ? isBn
                  ? 'তৈরি হচ্ছে...'
                  : 'Creating...'
                : isBn
                  ? 'অনুদান তৈরি করুন'
                  : 'Create Donation'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
