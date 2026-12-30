import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  HelpCircle,
  LifeBuoy,
  Send,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { translateAllergen } from '../utils/dishLocalization';
import { formatDhakaDateTime } from '../utils/format';

type SupportRoleFilter = 'ALL' | 'CUSTOMER' | 'RESTAURANT' | 'NGO';

interface FaqItem {
  id: string;
  role: Exclude<SupportRoleFilter, 'ALL'>;
  qEn: string;
  qBn: string;
  aEn: string;
  aBn: string;
}

interface SupportTicket {
  id: string;
  role: string;
  topic: string;
  email: string;
  message: string;
  createdAt: string;
}

const TICKETS_STORAGE_KEY = 'ecobite_support_tickets_v1';

const FAQS: FaqItem[] = [
  {
    id: 'faq-cust-1',
    role: 'CUSTOMER',
    qEn: 'How do I pay for my reserved meal?',
    qBn: 'রিজার্ভ করা খাবারের টাকা কীভাবে পরিশোধ করব?',
    aEn: 'EcoBite requires zero online payment. Reserve online to lock the current tier price, then show your 6-digit pickup code at the restaurant counter and pay cash.',
    aBn: 'EcoBite-এ কোনো অগ্রিম অনলাইন পেমেন্ট নেই। অ্যাপে বর্তমান দামে রিজার্ভ করে ৬ সংখ্যার পিকআপ কোড দোকানের কাউন্টারে দেখান ও নগদ টাকা দিন।',
  },
  {
    id: 'faq-cust-2',
    role: 'CUSTOMER',
    qEn: 'Can someone else pick up my order on my behalf?',
    qBn: 'আমার পরিবর্তে অন্য কেউ কি খাবারটি সংগ্রহ করতে পারবে?',
    aEn: 'Yes! On your Customer Dashboard Pickup Pass, add an Alternate Collector name (Ask-a-Friend) and share your pickup pass or 6-digit code with them.',
    aBn: 'হ্যাঁ! ক্রেতা ড্যাশবোর্ডের পিকআপ পাসে "বিকল্প সংগ্রহকারীর নাম" যোগ করে আপনার পিকআপ পাস বা ৬ সংখ্যার কোড বন্ধু/পরিবারকে শেয়ার করতে পারেন।',
  },
  {
    id: 'faq-cust-3',
    role: 'CUSTOMER',
    qEn: 'What happens if the price changes while I am viewing an item?',
    qBn: 'আমি খাবার দেখার সময় দাম পরিবর্তন হয়ে গেলে কী হবে?',
    aEn: 'EcoBite protects snapshot prices. If a tier drops or changes before checkout, you will be asked to confirm the updated price before finalizing your code.',
    aBn: 'EcoBite লাইভ স্ন্যাপশট মূল্য সংরক্ষণ করে। রিজার্ভ নিশ্চিত করার আগে দাম বদলে গেলে আপনাকে নতুন দাম দেখে নিশ্চিত করার সুযোগ দেওয়া হয়।',
  },
  {
    id: 'faq-rest-1',
    role: 'RESTAURANT',
    qEn: 'Does EcoBite charge upfront fees to list surplus meals?',
    qBn: 'উদ্বৃত্ত খাবার তালিকাভুক্ত করতে রেস্তোরাঁর কি কোনো অগ্রিম ফি লাগে?',
    aEn: 'Joining EcoBite as a partner restaurant is completely free. Once verified by an admin, you can publish, clone, extend closing times, and export CSV reports anytime.',
    aBn: 'পার্টনার রেস্তোরাঁ হিসেবে যুক্ত হতে কোনো অগ্রিম খরচ নেই। অ্যাডমিন অনুমোদনের পর বিনামূল্যে খাবার প্রকাশ, ক্লোন, সময় বৃদ্ধি ও CSV রিপোর্ট নিতে পারবেন।',
  },
  {
    id: 'faq-rest-2',
    role: 'RESTAURANT',
    qEn: 'How do I convert unsold meals into NGO donations?',
    qBn: 'বিক্রি না হওয়া খাবার কীভাবে এনজিওতে দান করব?',
    aEn: 'From your Restaurant Dashboard, click Donate on any active item with remaining stock and set a food-safety deadline (safe_until). Verified NGOs in your area are notified.',
    aBn: 'রেস্তোরাঁ ড্যাশবোর্ডে স্টক থাকা যেকোনো খাবারে "দান করুন" ক্লিক করে নিরাপদ খাওয়ার শেষ সময় নির্ধারণ করলেই আপনার এলাকার যাচাইকৃত এনজিওগুলো অফার দেখতে পাবে।',
  },
  {
    id: 'faq-ngo-1',
    role: 'NGO',
    qEn: 'How do NGOs verify donation pickup?',
    qBn: 'এনজিও কীভাবে অনুদান সংগ্রহ নিশ্চিত করবে?',
    aEn: 'Accept an available donation in your area, collect it before safe_until, and submit your digital e-signature in Confirm Food Received to generate an official collection receipt.',
    aBn: 'আপনার এলাকার অফার গ্রহণ করে নিরাপদ সময়ের আগে খাবার সংগ্রহ করুন এবং "খাবার গ্রহণ নিশ্চিত করুন" মোডালে ডিজিটাল স্বাক্ষর দিয়ে অফিশিয়াল রসিদ তৈরি করুন।',
  },
];

const ALLERGEN_KEYS = ['milk', 'egg', 'nuts', 'wheat', 'shellfish', 'soy'] as const;

export default function SupportPage() {
  const { user } = useAuth();
  const { lang, isBn } = useLanguage();

  const [roleFilter, setRoleFilter] = useState<SupportRoleFilter>('ALL');
  const [openFaqId, setOpenFaqId] = useState<string | null>('faq-cust-1');

  const [ticketRole, setTicketRole] = useState<string>(user?.role ?? 'CUSTOMER');
  const [ticketTopic, setTicketTopic] = useState<'ISSUE' | 'APPEAL' | 'QUESTION'>('ISSUE');
  const [ticketEmail, setTicketEmail] = useState(user?.email ?? '');
  const [ticketMessage, setTicketMessage] = useState('');
  const [tickets, setTickets] = useState<SupportTicket[]>(() => {
    try {
      const raw = window.localStorage.getItem(TICKETS_STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed as SupportTicket[];
      }
    } catch {
      // Ignore storage unavailability
    }
    return [];
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(TICKETS_STORAGE_KEY, JSON.stringify(tickets));
    } catch {
      // Ignore storage unavailability
    }
  }, [tickets]);

  const visibleFaqs =
    roleFilter === 'ALL' ? FAQS : FAQS.filter((item) => item.role === roleFilter);

  const handleSubmitTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketEmail.trim() || ticketMessage.trim().length < 8) {
      toast.error(
        isBn
          ? 'সঠিক ইমেইল ও কমপক্ষে ৮ অক্ষরের বিবরণ লিখুন।'
          : 'Please enter a valid email and at least 8 characters of detail.'
      );
      return;
    }

    const created: SupportTicket = {
      id: `SUP-${String(Date.now()).slice(-6)}`,
      role: ticketRole,
      topic: ticketTopic,
      email: ticketEmail.trim(),
      message: ticketMessage.trim(),
      createdAt: new Date().toISOString(),
    };
    setTickets((prev) => [created, ...prev]);
    setTicketMessage('');
    toast.success(
      isBn
        ? `সাপোর্ট টিকিট #${created.id} গ্রহণ করা হয়েছে!`
        : `Support ticket #${created.id} submitted!`
    );
  };

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-10">
      {/* Header */}
      <section className="rounded-3xl border border-fresh-green/20 bg-white p-6 shadow-sm sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-fresh-green/10 px-3 py-1 text-xs font-bold text-primary-green">
          <LifeBuoy className="h-3.5 w-3.5 text-fresh-green" aria-hidden="true" />
          {isBn ? 'সাহায্য ও খাদ্য নিরাপত্তা কেন্দ্র' : 'Support, Safety & FAQ Center'}
        </span>
        <h1 className="font-display-serif mt-3 text-3xl font-bold text-dark-text sm:text-4xl">
          {isBn
            ? 'সাহায্য কেন্দ্র, প্রশ্নোত্তর ও খাদ্য নিরাপত্তা গাইড'
            : 'Help Center, Allergens & Food Safety Guide'}
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-dark-text/75 sm:text-base">
          {isBn
            ? 'ক্রেতা, রেস্তোরাঁ ও এনজিওদের জন্য জরুরি প্রশ্নোত্তর, অ্যালার্জেন সতর্কতা এবং যেকোনো সমস্যা বা স্ট্রাইক আপিল জানানোর কেন্দ্র।'
            : 'Role-specific answers, Look-Smell-Taste freshness guidance, allergen precautions, and issue reporting for EcoBite users.'}
        </p>
      </section>

      {/* Food Safety & Allergen Framework */}
      <section id="food-safety" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2 text-primary-green">
            <Eye className="h-5 w-5 text-fresh-green" aria-hidden="true" />
            <h2 className="text-xl font-bold text-dark-text">
              {isBn
                ? 'খাদ্য নিরাপত্তা: "দেখুন • শুঁকুন • চেখে দেখুন"'
                : 'Look • Smell • Taste Freshness Guide'}
            </h2>
          </div>
          <p className="text-sm text-dark-text/75">
            {isBn
              ? 'উদ্বৃত্ত খাবার নিরাপদে উপভোগ করতে "Best Before" ও "Use By" তারিখের পার্থক্য জানা জরুরি:'
              : 'Understanding food date labels helps reduce waste safely without compromising health:'}
          </p>
          <div className="space-y-2.5 text-sm">
            <div className="rounded-xl border border-fresh-green/25 bg-soft-bg p-3.5">
              <p className="font-bold text-primary-green">
                {isBn ? '১. Best Before / সন্ধ্যা শেষ হওয়ার খাবার' : '1. Best Before / Surplus Kitchen Packs'}
              </p>
              <p className="mt-1 text-xs text-dark-text/80 sm:text-sm">
                {isBn
                  ? 'স্বাদ ও গন্ধ ঠিক থাকলে নির্ধারিত সময়ের পরেও খাওয়া নিরাপদ—পরিবেশনের আগে দেখে, শুঁকে ও একটু চেখে নিশ্চিত হোন।'
                  : 'Indicates peak quality rather than immediate spoilage. Check appearance, aroma, and taste before consuming.'}
              </p>
            </div>
            <div className="rounded-xl border border-red-200 bg-red-50/70 p-3.5">
              <p className="font-bold text-red-800">
                {isBn ? '২. Use By / Safe Until (কঠোর সময়সীমা)' : '2. Use By / Safe Until (Strict Cutoff)'}
              </p>
              <p className="mt-1 text-xs text-red-900/80 sm:text-sm">
                {isBn
                  ? 'দুধজাত, মাংস বা এনজিও অনুদানের ক্ষেত্রে নির্ধারিত "নিরাপদ সময়" পেরিয়ে গেলে সেই খাবার গ্রহণ বা ভক্ষণ করবেন না।'
                  : 'Applies to perishable dairy, meat, and NGO donations. Never consume past the safe-until food safety deadline.'}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2 text-primary-green">
            <ShieldAlert className="h-5 w-5 text-discount-gold" aria-hidden="true" />
            <h2 className="text-xl font-bold text-dark-text">
              {isBn ? 'অ্যালার্জেন ও ক্রস-কন্টামিনেশন সতর্কতা' : 'Allergen & Cross-Contamination Safety'}
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-dark-text/75">
            {isBn
              ? 'বেকারি ও সারপ্রাইজ বক্সে একাধিক খাবার একসাথে প্যাক হতে পারে। তীব্র অ্যালার্জি থাকলে পিকআপের আগে রেস্তোরাঁর কাউন্টারে সরাসরি উপাদান জিজ্ঞাসা করুন।'
              : 'Loose bakery goods and Surprise Boxes are packed from daily surplus and may carry cross-contact traces. Always double-check with counter staff if you have severe food allergies.'}
          </p>
          <div className="flex flex-wrap gap-2">
            {ALLERGEN_KEYS.map((key) => (
              <span
                key={key}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-soft-bg px-3 py-1 text-xs font-bold text-dark-text"
              >
                <AlertTriangle className="h-3.5 w-3.5 text-discount-gold" aria-hidden="true" />
                {translateAllergen(key, lang)}
              </span>
            ))}
          </div>
          <p className="rounded-xl bg-soft-bg px-3.5 py-2.5 text-xs text-dark-text/75">
            {isBn
              ? 'প্রতিটি খাবারের ডিটেইল পেজে নির্ধারিত অ্যালার্জেন ও হালাল/নিরামিষ/ঝাল ট্যাগ স্পষ্টভাবে দেখানো আছে।'
              : 'Every Meal Detail page explicitly highlights known allergens alongside Halal, Vegetarian, and Spicy tags.'}
          </p>
        </div>
      </section>

      {/* Interactive Role-Based FAQ */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-xl font-bold text-dark-text">
            <HelpCircle className="h-5 w-5 text-fresh-green" aria-hidden="true" />
            {isBn ? 'সাধারণ প্রশ্নোত্তর (FAQ)' : 'Frequently Asked Questions'}
          </h2>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'ALL', en: 'All Roles', bn: 'সবাই' },
                { id: 'CUSTOMER', en: 'Customers', bn: 'ক্রেতা' },
                { id: 'RESTAURANT', en: 'Restaurants', bn: 'রেস্তোরাঁ' },
                { id: 'NGO', en: 'Partner NGOs', bn: 'এনজিও' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setRoleFilter(tab.id);
                }}
                className={`min-h-[34px] rounded-full border px-3 text-xs font-semibold transition ${
                  roleFilter === tab.id
                    ? 'border-primary-green bg-primary-green text-white'
                    : 'border-slate-200 bg-soft-bg text-dark-text hover:border-fresh-green'
                }`}
              >
                {isBn ? tab.bn : tab.en}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80">
          {visibleFaqs.map((faq) => {
            const isOpen = openFaqId === faq.id;
            return (
              <div key={faq.id}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => {
                    setOpenFaqId(isOpen ? null : faq.id);
                  }}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-bold text-dark-text transition hover:bg-soft-bg/60"
                >
                  <span>{isBn ? faq.qBn : faq.qEn}</span>
                  {isOpen ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-primary-green" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-dark-text/60" aria-hidden="true" />
                  )}
                </button>
                {isOpen && (
                  <p className="border-t border-slate-100 bg-soft-bg/50 px-4 py-3 text-sm leading-relaxed text-dark-text/80">
                    {isBn ? faq.aBn : faq.aEn}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Report Issue / Strike Appeal Form */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
          <h2 className="flex items-center gap-2 text-xl font-bold text-dark-text">
            <Sparkles className="h-5 w-5 text-fresh-green" aria-hidden="true" />
            {isBn ? 'সমস্যা রিপোর্ট / স্ট্রাইক আপিল করুন' : 'Report an Issue or Submit Appeal'}
          </h2>
          <p className="mt-1 text-sm text-dark-text/70">
            {isBn
              ? 'অর্ডার, খাবারের মান, পিকআপ কোড বা অ্যাকাউন্ট স্ট্যাটাস নিয়ে কোনো সমস্যা হলে আমাদের জানান।'
              : 'Need help with a pickup, order issue, or account verification appeal? Send a report directly.'}
          </p>

          <form onSubmit={handleSubmitTicket} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="sup-role" className="mb-1 block text-xs font-semibold text-dark-text">
                  {isBn ? 'আপনার ভূমিকা' : 'Your Role'}
                </label>
                <select
                  id="sup-role"
                  value={ticketRole}
                  onChange={(e) => {
                    setTicketRole(e.target.value);
                  }}
                  className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                >
                  <option value="CUSTOMER">{isBn ? 'ক্রেতা' : 'Customer'}</option>
                  <option value="RESTAURANT">{isBn ? 'রেস্তোরাঁ' : 'Restaurant'}</option>
                  <option value="NGO">{isBn ? 'এনজিও' : 'Partner NGO'}</option>
                </select>
              </div>
              <div>
                <label htmlFor="sup-topic" className="mb-1 block text-xs font-semibold text-dark-text">
                  {isBn ? 'বিষয়' : 'Topic'}
                </label>
                <select
                  id="sup-topic"
                  value={ticketTopic}
                  onChange={(e) => {
                    setTicketTopic(e.target.value as 'ISSUE' | 'APPEAL' | 'QUESTION');
                  }}
                  className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                >
                  <option value="ISSUE">{isBn ? 'অর্ডার/খাবারের সমস্যা' : 'Order / Food Issue'}</option>
                  <option value="APPEAL">{isBn ? 'স্ট্রাইক / অ্যাকাউন্ট আপিল' : 'Strike / Account Appeal'}</option>
                  <option value="QUESTION">{isBn ? 'সাধারণ প্রশ্ন' : 'General Inquiry'}</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="sup-email" className="mb-1 block text-xs font-semibold text-dark-text">
                {isBn ? 'যোগাযোগের ইমেইল' : 'Contact Email'}
              </label>
              <input
                id="sup-email"
                type="email"
                required
                value={ticketEmail}
                onChange={(e) => {
                  setTicketEmail(e.target.value);
                }}
                placeholder="you@example.com"
                className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"
              />
            </div>

            <div>
              <label htmlFor="sup-msg" className="mb-1 block text-xs font-semibold text-dark-text">
                {isBn ? 'বিস্তারিত বিবরণ' : 'Details'}
              </label>
              <textarea
                id="sup-msg"
                required
                rows={3}
                value={ticketMessage}
                onChange={(e) => {
                  setTicketMessage(e.target.value);
                }}
                placeholder={
                  isBn
                    ? 'অর্ডার বা সমস্যার বিস্তারিত লিখুন...'
                    : 'Describe your pickup code, restaurant name, or issue...'
                }
                className="w-full rounded-xl border border-slate-200 p-3 text-sm"
              />
            </div>

            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary-green px-5 text-sm font-semibold text-white transition hover:bg-primary-green/90"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>{isBn ? 'রিপোর্ট পাঠান' : 'Submit Report'}</span>
            </button>
          </form>
        </div>

        {/* Submitted Tickets Log */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
          <h3 className="text-base font-bold text-dark-text">
            {isBn ? 'আপনার পাঠানো রিপোর্টসমূহ' : 'Your Submitted Reports'}
          </h3>
          {tickets.length === 0 ? (
            <p className="mt-3 text-xs text-dark-text/65">
              {isBn
                ? 'এখনো কোনো রিপোর্ট পাঠানো হয়নি।'
                : 'No support tickets submitted from this browser yet.'}
            </p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {tickets.slice(0, 5).map((t) => (
                <li
                  key={t.id}
                  className="rounded-xl border border-slate-200/80 bg-soft-bg p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2 font-bold text-primary-green">
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5 text-fresh-green" aria-hidden="true" />
                      {t.id}
                    </span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] text-dark-text">
                      {t.topic}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-dark-text/85">{t.message}</p>
                  <p className="mt-1 text-[10px] text-dark-text/60">
                    {formatDhakaDateTime(t.createdAt, lang)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
