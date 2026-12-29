import { Language } from '../context/LanguageContext';
import { DietaryTag, FoodCategory, FoodItem } from '../types';

export type AllergenKey = 'milk' | 'egg' | 'nuts' | 'wheat' | 'shellfish' | 'soy';

interface DishSeedLocalization {
  nameBn: string;
  descriptionBn: string;
  allergens: AllergenKey[];
  dietaryTags: DietaryTag[];
  isSurpriseBag?: boolean;
}

const DISH_LOCALIZATION_BY_ID: Partial<Record<string, DishSeedLocalization>> = {
  // Rice & Biryani
  'food-1': {
    nameBn: 'কাচ্চি বিরিয়ানি সারপ্লাস বক্স',
    descriptionBn: 'ফুড-গ্রেড বক্সে প্যাক করা টাটকা খাসির কাচ্চি বিরিয়ানি।',
    allergens: ['milk', 'nuts'],
    dietaryTags: ['halal', 'spicy'],
    isSurpriseBag: true,
  },
  'food-2': {
    nameBn: 'চিকেন তেহারি কম্বো',
    descriptionBn: 'সালাদ প্যাকসহ মসলাদার চিকেন তেহারি, সন্ধ্যায় নগদ পিকআপের জন্য প্রস্তুত।',
    allergens: ['milk'],
    dietaryTags: ['halal', 'spicy'],
  },
  'food-3': {
    nameBn: 'শাহী মোরগ পোলাও প্যাক',
    descriptionBn: 'চিনিগুঁড়া চাল ও রোস্টেড মুরগির সুগন্ধি শাহী মোরগ পোলাও।',
    allergens: ['milk', 'nuts'],
    dietaryTags: ['halal'],
  },
  'food-4': {
    nameBn: 'বিফ ভুনা খিচুড়ি বাউল',
    descriptionBn: 'ধীরে রান্না করা ঝাল গরুর মাংস ভুনা ও ডালের শাহী খিচুড়ি।',
    allergens: [],
    dietaryTags: ['halal', 'spicy'],
  },
  'food-5': {
    nameBn: 'হায়দ্রাবাদি চিকেন দম বিরিয়ানি',
    descriptionBn: 'জাফরান, পুদিনা ও রোস্ট চিকেন দিয়ে সাজানো সুগন্ধি বাসমতী দম বিরিয়ানি।',
    allergens: ['milk', 'nuts'],
    dietaryTags: ['halal', 'spicy'],
  },
  'food-6': {
    nameBn: 'বিফ তেহারি ফ্যামিলি পোরশন',
    descriptionBn: 'পুরান ঢাকার খাঁটি সরিষার তেলে রান্না করা গরুর মাংসের তেহারি।',
    allergens: [],
    dietaryTags: ['halal', 'spicy'],
  },
  'food-7': {
    nameBn: 'মাটন রেজালা ও পোলাও প্ল্যাটার',
    descriptionBn: 'কাজু বাদামের ক্রিমি মাটন রেজালা ও ঝরঝরে সাদা পোলাও।',
    allergens: ['milk', 'nuts'],
    dietaryTags: ['halal'],
  },
  'food-8': {
    nameBn: 'মসলা এগ বিরিয়ানি বক্স',
    descriptionBn: 'দুটি ভাজা মসলা ডিম ও রায়তাসহ ভরপেট সুগন্ধি বিরিয়ানি।',
    allergens: ['egg', 'milk'],
    dietaryTags: ['halal', 'spicy'],
  },
  'food-9': {
    nameBn: 'চিংড়ি পোলাও গুরমে বক্স',
    descriptionBn: 'দুপুরের জন্য সদ্য রান্না করা হালকা মসলার চিংড়ি পোলাও।',
    allergens: ['shellfish', 'milk'],
    dietaryTags: ['halal'],
  },

  // Bakery
  'food-10': {
    nameBn: 'ক্রসাঁ ও পেস্ট্রি সারপ্রাইজ ব্যাগ',
    descriptionBn: 'সকালে বেক করা বাটার ক্রসাঁ, ড্যানিশ ও সিনামন রোলের মিশ্রণ।',
    allergens: ['wheat', 'milk', 'egg'],
    dietaryTags: ['halal', 'veg'],
    isSurpriseBag: true,
  },
  'food-11': {
    nameBn: 'গ্লেজড সিনামন রোল ডুও',
    descriptionBn: 'ভ্যানিলা গ্লেজ দেওয়া নরম ও গরম দুটি ব্রায়োশ সিনামন রোল।',
    allergens: ['wheat', 'milk', 'egg'],
    dietaryTags: ['halal', 'veg'],
  },
  'food-12': {
    nameBn: 'ডাবল চকোলেট মাফিন প্যাক',
    descriptionBn: 'ডার্ক চকোলেট চিপস সমৃদ্ধ ৩টি বেকারি মাফিনের বক্স।',
    allergens: ['wheat', 'milk', 'egg'],
    dietaryTags: ['halal', 'veg'],
  },
  'food-13': {
    nameBn: 'রোজমেরি গার্লিক ফোকাচিয়া লোফ',
    descriptionBn: 'অলিভ অয়েল, রোস্টেড রসুন ও হার্বস দেওয়া নরম ফোকাচিয়া রুটি।',
    allergens: ['wheat'],
    dietaryTags: ['halal', 'veg'],
  },
  'food-14': {
    nameBn: 'রেড ভেলভেট পেস্ট্রি স্লাইস ডুও',
    descriptionBn: 'ক্রিম চিজ ফ্রস্টিংসহ দুটি রেড ভেলভেট স্পঞ্জ কেক স্লাইস।',
    allergens: ['wheat', 'milk', 'egg'],
    dietaryTags: ['halal', 'veg'],
  },
  'food-15': {
    nameBn: 'তাজা মিল্ক ব্রেড ও বান বান্ডেল',
    descriptionBn: 'একটি নরম মিল্ক লোফ ও চারটি তিলযুক্ত বার্গার বানের প্যাক।',
    allergens: ['wheat', 'milk'],
    dietaryTags: ['halal', 'veg'],
    isSurpriseBag: true,
  },
  'food-16': {
    nameBn: 'ভ্যানিলা কাস্টার্ড ড্যানিশ বক্স',
    descriptionBn: 'হালকা ভ্যানিলা কাস্টার্ড ভরা মুচমুচে পাফ পেস্ট্রি ড্যানিশ।',
    allergens: ['wheat', 'milk', 'egg'],
    dietaryTags: ['halal', 'veg'],
  },
  'food-17': {
    nameBn: 'কান্ট্রি সাওয়ারডো বোল',
    descriptionBn: 'সকাল ১১টায় সদ্য বেক করা ক্রাস্টি সাওয়ারডো পাউরুটি।',
    allergens: ['wheat'],
    dietaryTags: ['halal', 'veg'],
  },
  'food-18': {
    nameBn: 'বেকড আমন্ড বাটার টার্ট',
    descriptionBn: 'টোস্টেড কাঠবাদাম টপিংসহ ৪টি মুচমুচে বাটার টার্ট।',
    allergens: ['wheat', 'milk', 'nuts'],
    dietaryTags: ['halal', 'veg'],
  },

  // Fast Food
  'food-19': {
    nameBn: 'স্মোকড চিকেন স্যান্ডউইচ প্যাক',
    descriptionBn: 'দুপুরের জন্য তাজা তৈরি করা দুটি গ্রিলড ক্লাব স্যান্ডউইচ।',
    allergens: ['wheat', 'egg', 'milk'],
    dietaryTags: ['halal'],
  },
  'food-20': {
    nameBn: 'ক্রিস্পি চিকেন বার্গার মিল',
    descriptionBn: 'চেডার চিজ ও হার্ব মেয়োসহ ডাবল-ক্রাঞ্চ চিকেন ফিলে বার্গার।',
    allergens: ['wheat', 'milk', 'egg'],
    dietaryTags: ['halal'],
  },
  'food-21': {
    nameBn: 'লোডেড চিজ ফ্রাই ও উইংস',
    descriptionBn: '৪ পিস বিবিকিউ চিকেন উইংস ও সোনালি মশলাদার ফ্রেঞ্চ ফ্রাই।',
    allergens: ['milk', 'soy'],
    dietaryTags: ['halal', 'spicy'],
  },
  'food-22': {
    nameBn: 'বিফ শাওয়ারমা র‍্যাপ ডুও',
    descriptionBn: 'মসলাদার বিফ ও গার্লিক সস ভরা দুটি গ্রিলড ফ্ল্যাটব্রেড র‍্যাপ।',
    allergens: ['wheat', 'milk'],
    dietaryTags: ['halal', 'spicy'],
  },
  'food-23': {
    nameBn: 'বিবিকিউ চিকেন সাব স্যান্ডউইচ',
    descriptionBn: 'স্মোকি বিবিকিউ চিকেন ও তাজা সবজিসহ ১২ ইঞ্চি টোস্টেড সাব।',
    allergens: ['wheat', 'milk'],
    dietaryTags: ['halal'],
  },
  'food-24': {
    nameBn: 'পেরি-পেরি টেন্ডার ও ডিপ বক্স',
    descriptionBn: 'সিগনেচার চিলি ডিপসহ ৫ পিস ক্রিস্পি পেরি-পেরি চিকেন টেন্ডার।',
    allergens: ['wheat'],
    dietaryTags: ['halal', 'spicy'],
  },
  'food-25': {
    nameBn: 'ক্লাসিক স্ম্যাশ বার্গার সিঙ্গেল',
    descriptionBn: 'ব্রায়োশ বান, ক্যারামেলাইজড পেঁয়াজ ও গলানো চিজসহ স্ম্যাশ বার্গার।',
    allergens: ['wheat', 'milk', 'egg'],
    dietaryTags: ['halal'],
  },
  'food-26': {
    nameBn: 'স্পাইসি চিকেন কেসাডিলা',
    descriptionBn: 'গ্রিলড চিকেন ও মোজারেলা চিজ ভরা টোস্টেড টরটিয়া স্লাইস।',
    allergens: ['wheat', 'milk'],
    dietaryTags: ['halal', 'spicy'],
  },
  'food-27': {
    nameBn: 'ক্রিস্পি ফিশ অ্যান্ড চিপস বক্স',
    descriptionBn: 'ফ্রাই ও টার্টার সসসহ সোনালি ভাজা ডোরি ফিশ ফিলে।',
    allergens: ['shellfish', 'wheat', 'egg'],
    dietaryTags: ['halal'],
  },

  // Snacks
  'food-28': {
    nameBn: 'সন্ধ্যার সমুচা ও সিঙ্গারা বক্স',
    descriptionBn: 'তেঁতুলের চাটনিসহ ৮ পিসের মুচমুচে সমুচা ও সিঙ্গারার বক্স।',
    allergens: ['wheat'],
    dietaryTags: ['halal', 'veg'],
    isSurpriseBag: true,
  },
  'food-29': {
    nameBn: 'চিকেন রোল ও কাটলেট প্যাক',
    descriptionBn: 'দুটি ক্রিস্পি চিকেন রোল ও দুটি ব্রেডক্রাম্ব কাটলেট।',
    allergens: ['wheat', 'egg'],
    dietaryTags: ['halal'],
  },
  'food-30': {
    nameBn: 'পেঁয়াজু ও বেগুনি সন্ধ্যার প্ল্যাটার',
    descriptionBn: 'সদ্য ভাজা মুচমুচে ডালের পেঁয়াজু ও বেগুনির প্যাক (১০ পিস)।',
    allergens: [],
    dietaryTags: ['halal', 'veg'],
  },
  'food-31': {
    nameBn: 'ভেজিটেবল স্প্রিং রোল বক্স (৬ পিস)',
    descriptionBn: 'সুইট চিলি সসসহ হালকা ভাজা সবজির স্প্রিং রোল।',
    allergens: ['wheat', 'soy'],
    dietaryTags: ['halal', 'veg'],
  },
  'food-32': {
    nameBn: 'ফ্লেকি বিফ প্যাটিস ত্রয়ী',
    descriptionBn: 'মসলাদার বিফ কিমা ভরা তিনটি পাফ-পেস্ট্রি প্যাটিস।',
    allergens: ['wheat', 'milk'],
    dietaryTags: ['halal', 'spicy'],
  },
  'food-33': {
    nameBn: 'ডিম চপ ও শামী কাবাব বক্স',
    descriptionBn: 'গরম অবস্থায় প্যাক করা ৪ পিস জনপ্রিয় দেশীয় নাশতা।',
    allergens: ['egg'],
    dietaryTags: ['halal', 'spicy'],
  },
  'food-34': {
    nameBn: 'মসলা পটেটো ওয়েজেস টাব',
    descriptionBn: 'গার্লিক ডিপসহ ওভেনে বেক করা মশলাদার পটেটো ওয়েজেস।',
    allergens: ['milk'],
    dietaryTags: ['halal', 'veg', 'spicy'],
  },
  'food-35': {
    nameBn: 'ক্রিস্পি চিকেন পাকোড়া বক্স',
    descriptionBn: 'পুদিনার চাটনিসহ বোনলেস ক্রিস্পি চিকেন পাকোড়া।',
    allergens: ['wheat'],
    dietaryTags: ['halal', 'spicy'],
  },
  'food-36': {
    nameBn: 'দেশি ঝালমুড়ি ও ছোলা কিট',
    descriptionBn: 'সরিষার তেল ও মসলাদার ছোলাসহ সিল করা মুচমুচে ঝালমুড়ি প্যাক।',
    allergens: ['nuts'],
    dietaryTags: ['halal', 'veg', 'spicy'],
  },

  // Desserts
  'food-37': {
    nameBn: 'বগুড়ার শাহী মিষ্টি দই হাঁড়ি',
    descriptionBn: 'পেস্তাবাদাম টপিংসহ মাটির হাঁড়িতে পাতা ক্যারামেলাইজড মিষ্টি দই।',
    allergens: ['milk', 'nuts'],
    dietaryTags: ['halal', 'veg'],
  },
  'food-38': {
    nameBn: 'ক্রিমি জাফরান রসমালাই বাটি',
    descriptionBn: 'এলাচ ও জাফরান দুধের মালাইয়ে ভেজানো নরম রসমালাই।',
    allergens: ['milk', 'nuts'],
    dietaryTags: ['halal', 'veg'],
  },
  'food-39': {
    nameBn: 'চমচম ও কালোজাম মিষ্টির বক্স',
    descriptionBn: 'মাওয়া গুঁড়ো দেওয়া ৬ পিস ক্লাসিক বাঙালি মিষ্টির বক্স।',
    allergens: ['milk', 'wheat'],
    dietaryTags: ['halal', 'veg'],
    isSurpriseBag: true,
  },
  'food-40': {
    nameBn: 'গরম রসের গোলাপজাম কাপ',
    descriptionBn: 'কুচানো পেস্তাবাদামসহ ৪ পিস নরম সোনালি গোলাপজাম।',
    allergens: ['milk', 'wheat', 'nuts'],
    dietaryTags: ['halal', 'veg'],
  },
  'food-41': {
    nameBn: 'শাহী পেস্তা ফিরনি বাটি',
    descriptionBn: 'গোলাপজল, এলাচ ও বাদাম দিয়ে ধীরে রান্না করা শাহী ফিরনি।',
    allergens: ['milk', 'nuts'],
    dietaryTags: ['halal', 'veg'],
  },
  'food-42': {
    nameBn: 'ক্লাসিক ক্যারামেল কাস্টার্ড পুডিং',
    descriptionBn: 'অ্যাম্বার ক্যারামেল গ্লেজসহ মসৃণ বেকড ভ্যানিলা পুডিং।',
    allergens: ['milk', 'egg'],
    dietaryTags: ['halal', 'veg'],
  },
  'food-43': {
    nameBn: 'ডার্ক ফাজ চকোলেট ব্রাউনি বক্স',
    descriptionBn: 'বেলজিয়ান কোকো দিয়ে তৈরি ৪ পিস ফাজ চকোলেট ব্রাউনি।',
    allergens: ['wheat', 'milk', 'egg'],
    dietaryTags: ['halal', 'veg'],
  },
  'food-44': {
    nameBn: 'পেস্তা বাকলাভা অ্যাসর্টমেন্ট',
    descriptionBn: 'মধু ও পেস্তাবাদামের স্তরে সাজানো ৬ পিস মুচমুচে বাকলাভা।',
    allergens: ['wheat', 'nuts', 'milk'],
    dietaryTags: ['halal', 'veg'],
  },
  'food-45': {
    nameBn: 'সাদা রসগোল্লা ও সন্দেশ প্ল্যাটার',
    descriptionBn: 'তাজা ছানার সন্দেশ ও তুলতুলে রসগোল্লার মিষ্টি আয়োজন।',
    allergens: ['milk'],
    dietaryTags: ['halal', 'veg'],
  },

  // Beverages
  'food-46': {
    nameBn: 'কোল্ড ব্রু ও ফ্রেশ লাইম বোতল',
    descriptionBn: 'টেকঅ্যাওয়ের জন্য আজই তৈরি করা সিলড ঠান্ডা পানীয়।',
    allergens: [],
    dietaryTags: ['halal', 'veg'],
    isSurpriseBag: true,
  },
  'food-47': {
    nameBn: 'জাফরান ম্যাংগো লাচ্ছি (২ বোতল)',
    descriptionBn: 'সিল করা ৩০০ মিলি বোতলে পাকা আম ও দইয়ের ক্রিমি লাচ্ছি।',
    allergens: ['milk'],
    dietaryTags: ['halal', 'veg'],
  },
  'food-48': {
    nameBn: 'ফ্রেশ মিন্ট লেমন কুলার প্যাক',
    descriptionBn: 'পুদিনা ও তাজা লেবুর সতেজ দুই বোতল ড্রিংক।',
    allergens: [],
    dietaryTags: ['halal', 'veg'],
  },
  'food-49': {
    nameBn: 'আইসড মাচা ওট ল্যাটে বোতল',
    descriptionBn: 'ঠান্ডা ওট মিল্কের সাথে ব্লেন্ড করা সেরিমোনিয়াল গ্রিন টি।',
    allergens: [],
    dietaryTags: ['halal', 'veg'],
  },
  'food-50': {
    nameBn: 'পুরান ঢাকার স্পেশাল বোরহানি (৫০০ মিলি)',
    descriptionBn: 'পুদিনা, জিরা ও বিট লবণ মিশ্রিত ঐতিহ্যবাহী মসলাদার বোরহানি।',
    allergens: ['milk'],
    dietaryTags: ['halal', 'veg', 'spicy'],
  },
  'food-51': {
    nameBn: 'কোল্ড-প্রেসড তরমুজের জুস',
    descriptionBn: 'কোনো বাড়তি চিনি ছাড়া ১০০% খাঁটি ঠান্ডা তরমুজের জুস।',
    allergens: [],
    dietaryTags: ['halal', 'veg'],
  },
  'food-52': {
    nameBn: 'আইসড ক্যারামেল ম্যাকিয়াটো কাপ',
    descriptionBn: 'দুধ ও ক্যারামেলের ওপর ডাবল-শট এসপ্রেসো কফি।',
    allergens: ['milk'],
    dietaryTags: ['halal', 'veg'],
  },
  'food-53': {
    nameBn: 'এলাচ মসলা চা ফ্লাস্ক (২ কাপ)',
    descriptionBn: 'সবুজ এলাচ ও আদা দিয়ে তৈরি সুগন্ধি ঘন দুধ চা।',
    allergens: ['milk'],
    dietaryTags: ['halal', 'veg'],
  },
  'food-54': {
    nameBn: 'চিলড স্ট্রবেরি ইয়োগার্ট স্মুদি',
    descriptionBn: 'দই ও তাজা স্ট্রবেরি ব্লেন্ড করা ঘন ঠান্ডা স্মুদি।',
    allergens: ['milk'],
    dietaryTags: ['halal', 'veg'],
  },
};

const CATEGORY_PHOTO_PREFIX: Record<FoodCategory, string> = {
  'Rice & Biryani': 'rice-biryani',
  Bakery: 'bakery',
  'Fast Food': 'fast-food',
  Snacks: 'snacks',
  Desserts: 'desserts',
  Beverages: 'beverages',
};

function buildCategoryGallery(category: FoodCategory, primaryUrl: string): string[] {
  const prefix = CATEGORY_PHOTO_PREFIX[category];
  const candidates = [
    primaryUrl,
    `/images/foods/${prefix}-1.jpg`,
    `/images/foods/${prefix}-2.jpg`,
    `/images/foods/${prefix}-3.jpg`,
  ].filter(Boolean);

  const unique: string[] = [];
  for (const src of candidates) {
    if (!unique.includes(src)) {
      unique.push(src);
    }
    if (unique.length >= 3) break;
  }
  return unique;
}

export function getFoodTitle(
  food: Pick<FoodItem, 'id' | 'name' | 'nameBn'>,
  lang: Language
): string {
  if (lang === 'en') return food.name;
  if (food.nameBn) return food.nameBn;
  return DISH_LOCALIZATION_BY_ID[food.id]?.nameBn ?? food.name;
}

export function getFoodDescription(
  food: Pick<FoodItem, 'id' | 'description' | 'descriptionBn'>,
  lang: Language
): string {
  if (lang === 'en') return food.description;
  if (food.descriptionBn) return food.descriptionBn;
  return DISH_LOCALIZATION_BY_ID[food.id]?.descriptionBn ?? food.description;
}

export function getFoodDetailsExtras(
  food: Pick<
    FoodItem,
    'id' | 'category' | 'imageUrl' | 'imageGallery' | 'allergens' | 'dietaryTags' | 'isSurpriseBag'
  >
): {
  imageGallery: string[];
  allergens: AllergenKey[];
  dietaryTags: DietaryTag[];
  isSurpriseBag: boolean;
} {
  const seed = DISH_LOCALIZATION_BY_ID[food.id];
  return {
    imageGallery:
      food.imageGallery && food.imageGallery.length > 0
        ? food.imageGallery
        : buildCategoryGallery(food.category, food.imageUrl),
    allergens: (food.allergens as AllergenKey[] | undefined) ?? seed?.allergens ?? [],
    dietaryTags: food.dietaryTags ?? seed?.dietaryTags ?? ['halal'],
    isSurpriseBag: food.isSurpriseBag ?? seed?.isSurpriseBag ?? false,
  };
}

const ALLERGEN_LABELS: Record<AllergenKey, { en: string; bn: string }> = {
  milk: { en: 'Dairy/Milk', bn: 'দুধ' },
  egg: { en: 'Egg', bn: 'ডিম' },
  nuts: { en: 'Nuts', bn: 'বাদাম' },
  wheat: { en: 'Wheat/Gluten', bn: 'গম' },
  shellfish: { en: 'Prawn/Fish', bn: 'মাছ/চিংড়ি' },
  soy: { en: 'Soy', bn: 'সয়া' },
};

export function translateAllergen(key: string, lang: Language): string {
  const map: Partial<Record<string, { en: string; bn: string }>> = ALLERGEN_LABELS;
  const entry = map[key];
  if (!entry) return key;
  return lang === 'bn' ? entry.bn : entry.en;
}

const DIETARY_LABELS: Record<DietaryTag, { en: string; bn: string }> = {
  halal: { en: 'Halal', bn: 'হালাল' },
  veg: { en: 'Vegetarian', bn: 'নিরামিষ' },
  spicy: { en: 'Spicy', bn: 'ঝাল' },
};

export function translateDietaryTag(tag: DietaryTag, lang: Language): string {
  return lang === 'bn' ? DIETARY_LABELS[tag].bn : DIETARY_LABELS[tag].en;
}

export function translatePricingReason(reason: string, lang: Language): string {
  if (lang === 'en') return reason;
  if (reason.includes('More than 4 hours')) {
    return 'বন্ধের ৪ ঘণ্টার বেশি বাকি (০% ধাপ)';
  }
  if (reason.includes('2 to 4 hours')) {
    return 'বন্ধের ২ থেকে ৪ ঘণ্টা বাকি (২০% ধাপ)';
  }
  if (reason.includes('1 to 2 hours')) {
    return 'বন্ধের ১ থেকে ২ ঘণ্টা বাকি (৩৫% ধাপ)';
  }
  if (reason.includes('30m to 1h')) {
    return 'বন্ধের ৩০ মি. থেকে ১ ঘণ্টা বাকি (৫০% ধাপ)';
  }
  if (reason.includes('Under 30 minutes')) {
    return 'বন্ধের ৩০ মিনিটের কম বাকি (৬০% ধাপ)';
  }
  if (reason.includes('Dynamic tier adjustment')) {
    return 'বন্ধের বাকি সময়ের ভিত্তিতে স্বয়ংক্রিয় মূল্য সমন্বয়';
  }
  return reason;
}
