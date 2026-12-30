import { HeartHandshake, Quote, ShieldCheck, Star, Store, UserCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useReviews } from '../context/ReviewsContext';
import { translateArea } from '../utils/i18n';

type ReviewerKind = 'customer' | 'donor' | 'ngo';

interface ReviewItem {
  id: string;
  kind: ReviewerKind;
  nameEn: string;
  nameBn: string;
  roleEn: string;
  roleBn: string;
  areaEn: string;
  areaBn: string;
  quoteEn: string;
  quoteBn: string;
  highlightEn: string;
  highlightBn: string;
  rating?: number;
}

const ROW_ONE_REVIEWS: ReviewItem[] = [
  {
    id: 'rev-1',
    kind: 'customer',
    nameEn: 'Nusrat Jahan',
    nameBn: 'নুসরাত জাহান',
    roleEn: 'Customer Review',
    roleBn: 'ক্রেতা রিভিউ',
    areaEn: 'Dhanmondi',
    areaBn: 'ধানমন্ডি',
    quoteEn:
      'Picked up a fresh Kacchi box at 60% off right before 10 PM. Counter handoff with the 6-digit code took 20 seconds.',
    quoteBn:
      'রাত ১০টার আগে ৬০% ছাড়ে একদম গরম কাচ্চি বক্স পেয়েছি। ৬ সংখ্যার কোড দেখিয়ে মাত্র ২০ সেকেন্ডেই খাবার হাতে পেলাম।',
    highlightEn: 'Saved ৳4,200/mo',
    highlightBn: 'মাসিক সাশ্রয় ৳৪,২০০+',
  },
  {
    id: 'rev-2',
    kind: 'donor',
    nameEn: 'Dhaka Kitchen House',
    nameBn: 'ঢাকা কিচেন হাউস',
    roleEn: 'Donor & Restaurant',
    roleBn: 'ডোনার ও রেস্তোরাঁ',
    areaEn: 'Dhanmondi',
    areaBn: 'ধানমন্ডি',
    quoteEn:
      'Instead of discarding surplus biryani at closing, we sell 80% to students and donate the rest safely to local NGOs.',
    quoteBn:
      'দোকান বন্ধের সময় বাড়তি বিরিয়ানি নষ্ট না হয়ে ৮০% বিক্রি হয় আর বাকি খাবার নিরাপদে এলাকার এনজিওতে দান করতে পারি।',
    highlightEn: '92% less waste',
    highlightBn: 'অপচয় কমেছে ৯২%',
  },
  {
    id: 'rev-3',
    kind: 'customer',
    nameEn: 'Tanvir Ahmed',
    nameBn: 'তানভীর আহমেদ',
    roleEn: 'Customer Review',
    roleBn: 'ক্রেতা রিভিউ',
    areaEn: 'Banani',
    areaBn: 'বনানী',
    quoteEn:
      'Cash on pickup is super convenient—no card needed. I grab sourdough loaves and muffins on my way home from office.',
    quoteBn:
      'দোকানে গিয়ে নগদ দেওয়ার সিস্টেমটা দারুণ সহজ। অফিস শেষে ফেরার পথে অর্ধেক দামে তাজা ব্রেড ও মাফিন নিয়ে নিই।',
    highlightEn: '14 meals rescued',
    highlightBn: '১৪টি খাবার উদ্ধার',
  },
  {
    id: 'rev-4',
    kind: 'donor',
    nameEn: 'Gulshan Crust & Crumb',
    nameBn: 'গুলশান ক্রাস্ট অ্যান্ড ক্রাম্ব',
    roleEn: 'Donor & Restaurant',
    roleBn: 'ডোনার ও রেস্তোরাঁ',
    areaEn: 'Gulshan',
    areaBn: 'গুলশান',
    quoteEn:
      'One-click clone lets our bakery staff relist leftover pastry bags in seconds before evening rush ends.',
    quoteBn:
      'এক ক্লিকেই আমাদের বেকারির কর্মীরা সন্ধ্যায় অবিক্রীত পেস্ট্রি ব্যাগগুলো নতুন করে লিস্ট করতে পারেন—খুবই সময় সাশ্রয়ী।',
    highlightEn: '৳28k+ recovered',
    highlightBn: '৳২৮,০০০+ সাশ্রয়',
  },
  {
    id: 'rev-5',
    kind: 'ngo',
    nameEn: 'Asha Food Relief',
    nameBn: 'আশা ফুড রিলিফ',
    roleEn: 'NGO Review',
    roleBn: 'এনজিও রিভিউ',
    areaEn: 'Dhanmondi',
    areaBn: 'ধানমন্ডি',
    quoteEn:
      'Every donation lists exact portions and safe-until times so our volunteers reach verified kitchens without delay.',
    quoteBn:
      'প্রতিটি অনুদানে খাবারের পরিমাণ ও নিরাপদ সময় লেখা থাকায় আমাদের স্বেচ্ছাসেবীরা দ্রুত সংগ্রহ করে রাতের খাবার পৌঁছে দিতে পারেন।',
    highlightEn: '180+ meals shared',
    highlightBn: '১৮০+ খাবার বিতরণ',
  },
];

const ROW_TWO_REVIEWS: ReviewItem[] = [
  {
    id: 'rev-6',
    kind: 'ngo',
    nameEn: 'Mirpur Hope Foundation',
    nameBn: 'মিরপুর হোপ ফাউন্ডেশন',
    roleEn: 'NGO Review',
    roleBn: 'এনজিও রিভিউ',
    areaEn: 'Mirpur',
    areaBn: 'মিরপুর',
    quoteEn:
      'Area-matched alerts ensure hot surplus khichuri and snacks reach shelter families within 25 minutes.',
    quoteBn:
      'এলাকাভিত্তিক অ্যালার্টের কারণে গরম খিচুড়ি ও নাশতা মাত্র ২৫ মিনিটের মধ্যে আশ্রয়কেন্দ্রে পৌঁছে দেওয়া সম্ভব হচ্ছে।',
    highlightEn: '25-min dispatch',
    highlightBn: '২৫ মিনিটে সংগ্রহ',
  },
  {
    id: 'rev-7',
    kind: 'donor',
    nameEn: 'Uttara Spice & Grill',
    nameBn: 'উত্তরা স্পাইস অ্যান্ড গ্রিল',
    roleEn: 'Donor & Restaurant',
    roleBn: 'ডোনার ও রেস্তোরাঁ',
    areaEn: 'Uttara',
    areaBn: 'উত্তরা',
    quoteEn:
      'Automatic price drops bring evening foot traffic right when our kitchen wants to clear fresh grill platters.',
    quoteBn:
      'সময় অনুযায়ী স্বয়ংক্রিয় ছাড়ের কারণে বন্ধের আগে অনেক নতুন ক্রেতা আসেন এবং তাজা খাবার অপচয় হয় না।',
    highlightEn: 'Zero leftovers',
    highlightBn: 'শূন্য দৈনিক অপচয়',
  },
  {
    id: 'rev-8',
    kind: 'customer',
    nameEn: 'Maliha Rahman',
    nameBn: 'মালিহা রহমান',
    roleEn: 'Customer Review',
    roleBn: 'ক্রেতা রিভিউ',
    areaEn: 'Mohammadpur',
    areaBn: 'মোহাম্মদপুর',
    quoteEn:
      'Allergen tags and countdown timers help me choose safe desserts for my family at half the regular cost.',
    quoteBn:
      'অ্যালার্জেন সতর্কতা ও লাইভ টাইমার দেখে পরিবারের জন্য অর্ধেক দামে নিরাপদ মিষ্টি ও পুডিং অর্ডার করতে পারি।',
    highlightEn: '50% avg savings',
    highlightBn: 'গড়ে ৫০% সাশ্রয়',
  },
  {
    id: 'rev-9',
    kind: 'ngo',
    nameEn: 'Shobuj Bangla Aid',
    nameBn: 'সবুজ বাংলা এইড',
    roleEn: 'NGO Review',
    roleBn: 'এনজিও রিভিউ',
    areaEn: 'Bashundhara',
    areaBn: 'বসুন্ধরা',
    quoteEn:
      'Transparent handover tracking gives both donors and our volunteer teams complete confidence every night.',
    quoteBn:
      'স্বচ্ছ হ্যান্ডওভার ট্র্যাকিংয়ের ফলে ডোনার রেস্তোরাঁ ও আমাদের স্বেচ্ছাসেবী দল নিশ্চিন্তে প্রতিদিন খাবার বিতরণ করতে পারে।',
    highlightEn: 'Verified handoffs',
    highlightBn: 'যাচাইকৃত বিতরণ',
  },
  {
    id: 'rev-10',
    kind: 'donor',
    nameEn: 'Pallabi Heritage Kitchen',
    nameBn: 'পল্লবী হেরিটেজ কিচেন',
    roleEn: 'Donor & Restaurant',
    roleBn: 'ডোনার ও রেস্তোরাঁ',
    areaEn: 'Pallabi',
    areaBn: 'পল্লবী',
    quoteEn:
      'EcoBite turned our late-night unsold tehari into community goodwill and steady cost recovery.',
    quoteBn:
      'EcoBite আমাদের রাতের অবিক্রীত তেহারিকে সামাজিক ভালোবাসা ও খরচ পুনরুদ্ধারের দারুণ মাধ্যমে পরিণত করেছে।',
    highlightEn: '45+ donations',
    highlightBn: '৪৫+ সফল অনুদান',
  },
];

function ReviewCard({ review, isBn }: { review: ReviewItem; isBn: boolean }) {
  const Icon =
    review.kind === 'customer'
      ? UserCheck
      : review.kind === 'ngo'
        ? HeartHandshake
        : Store;

  const badgeClass =
    review.kind === 'customer'
      ? 'bg-fresh-green/12 text-primary-green'
      : review.kind === 'ngo'
        ? 'bg-discount-gold/25 text-primary-green'
        : 'bg-primary-green/10 text-primary-green';

  return (
    <article className="flex w-[300px] shrink-0 flex-col justify-between rounded-2xl border border-slate-200/85 bg-white p-4 shadow-xs sm:w-[340px]">
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badgeClass}`}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isBn ? review.roleBn : review.roleEn}</span>
          </span>
          <div
            className="flex items-center gap-0.5 text-discount-gold"
            aria-label={`${String(review.rating ?? 5)} stars`}
          >
            {[1, 2, 3, 4, 5].map((n) => (
              <Star
                key={n}
                className={`h-3.5 w-3.5 ${(review.rating ?? 5) >= n ? 'fill-current' : 'opacity-30'}`}
                aria-hidden="true"
              />
            ))}
          </div>
        </div>

        <div className="flex items-start gap-2">
          <Quote className="mt-0.5 h-4 w-4 shrink-0 text-fresh-green/70" aria-hidden="true" />
          <p className="line-clamp-3 text-xs leading-relaxed text-dark-text/85 sm:text-sm">
            {isBn ? review.quoteBn : review.quoteEn}
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1 truncate font-bold text-dark-text">
            <span className="truncate">{isBn ? review.nameBn : review.nameEn}</span>
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-fresh-green" aria-hidden="true" />
          </p>
          <p className="text-[11px] text-dark-text/60">
            {isBn ? review.areaBn : review.areaEn}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-soft-bg px-2.5 py-0.5 text-[11px] font-bold text-primary-green">
          {isBn ? review.highlightBn : review.highlightEn}
        </span>
      </div>
    </article>
  );
}

export function ReviewsMarqueeSection() {
  const { lang, isBn } = useLanguage();
  const { userReviews } = useReviews();

  const mappedUserReviews: ReviewItem[] = userReviews.map((ur) => ({
    id: ur.id,
    kind: ur.kind,
    nameEn: ur.authorName,
    nameBn: ur.authorName,
    roleEn:
      ur.kind === 'customer'
        ? 'Verified Customer'
        : ur.kind === 'ngo'
          ? 'Partner NGO'
          : 'Partner Donor',
    roleBn:
      ur.kind === 'customer'
        ? 'ক্রেতা রিভিউ'
        : ur.kind === 'ngo'
          ? 'এনজিও রিভিউ'
          : 'ডোনার রিভিউ',
    areaEn: ur.area,
    areaBn: translateArea(ur.area, lang),
    quoteEn: ur.comment,
    quoteBn: ur.comment,
    highlightEn: `${String(ur.rating)}★ Verified`,
    highlightBn: `${String(ur.rating)}★ যাচাইকৃত`,
    rating: ur.rating,
  }));

  const row1 = [
    ...mappedUserReviews.filter((r) => r.kind === 'customer'),
    ...ROW_ONE_REVIEWS,
  ];
  const row2 = [
    ...mappedUserReviews.filter((r) => r.kind !== 'customer'),
    ...ROW_TWO_REVIEWS,
  ];

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-dark-text">
          {isBn
            ? 'ক্রেতা, ডোনার ও এনজিওদের রিভিউ'
            : 'Customer, Donor & NGO Reviews'}
        </h2>
        <p className="text-sm text-dark-text/70">
          {isBn
            ? 'প্রতিদিন যাঁরা EcoBite ব্যবহার করে খাবার বাঁচাচ্ছেন ও শেয়ার করছেন তাঁদের মতামত।'
            : 'Real feedback from customers, restaurant donors, and partner NGOs across Dhaka.'}
        </p>
      </div>

      <div className="space-y-4">
        {/* Row 1: Right -> Left */}
        <div className="ecobite-marquee-group overflow-hidden py-1">
          <div
            className="ecobite-marquee-track ecobite-marquee-rtl flex w-max gap-4"
            data-direction="rtl"
          >
            {[0, 1].map((dupIdx) => (
              <div key={dupIdx} className="flex shrink-0 gap-4" aria-hidden={dupIdx === 1}>
                {row1.map((review) => (
                  <ReviewCard key={`${String(dupIdx)}-${review.id}`} review={review} isBn={isBn} />
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Row 2: Left -> Right */}
        <div className="ecobite-marquee-group overflow-hidden py-1">
          <div
            className="ecobite-marquee-track ecobite-marquee-ltr flex w-max gap-4"
            data-direction="ltr"
          >
            {[0, 1].map((dupIdx) => (
              <div key={dupIdx} className="flex shrink-0 gap-4" aria-hidden={dupIdx === 1}>
                {row2.map((review) => (
                  <ReviewCard key={`${String(dupIdx)}-${review.id}`} review={review} isBn={isBn} />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
