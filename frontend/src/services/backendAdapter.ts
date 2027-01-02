import {
  Area,
  AREAS,
  Donation,
  DonationStatus,
  FoodCategory,
  FoodItem,
  Order,
  OrderStatus,
  PricingLog,
  User,
  UserRole,
  UserStatus,
} from '../types';

export interface BackendAreaRef {
  id: string;
  name: string;
}

export interface BackendOrgRef {
  id: string;
  name: string;
  address?: string;
  phone?: string;
  registrationNo?: string;
  status?: 'pending' | 'approved' | 'suspended';
  area?: BackendAreaRef | null;
}

export interface BackendUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'customer' | 'shop' | 'charity' | 'admin';
  status?: 'active' | 'suspended';
  areaId?: string | null;
  area?: BackendAreaRef | null;
  emailVerifiedAt?: string | null;
  createdAt?: string;
  shop?: BackendOrgRef | null;
  charity?: BackendOrgRef | null;
}

export interface BackendItem {
  id: string;
  shopId: string;
  name: string;
  description?: string | null;
  category: string;
  imageUrl?: string | null;
  allergens?: string[];
  isSurpriseBag?: boolean;
  basePrice: number;
  minPrice: number;
  currentPrice: number;
  discountPercentage?: number;
  qty: number;
  madeAt?: string;
  safeUntil?: string;
  closesAt: string;
  createdAt?: string;
  priceAvailable?: boolean;
  schedule?: { discount: number; price: number; at: string }[];
  shop?: BackendOrgRef | null;
}

export interface BackendReservation {
  id: string;
  itemId: string;
  shopId: string;
  customerId: string;
  qty: number;
  unitPrice: number;
  pickupCode?: string;
  status: 'reserved' | 'picked_up' | 'cancelled' | 'expired';
  expiresAt: string;
  pickedUpAt?: string | null;
  createdAt: string;
  item?: {
    id?: string;
    name?: string;
    imageUrl?: string | null;
    basePrice?: number;
    closesAt?: string;
  } | null;
  shop?: BackendOrgRef | null;
  customer?: { name?: string; phone?: string } | null;
}

export interface BackendDonation {
  id: string;
  itemId: string;
  charityId?: string;
  qty: number;
  status: 'pending' | 'accepted' | 'rejected' | 'timed_out' | 'collected' | 'unclaimed';
  respondBy?: string;
  collectBy?: string;
  respondedAt?: string | null;
  collectedAt?: string | null;
  collectorSignature?: string | null;
  receiptNumber?: string | null;
  createdAt: string;
  item?: {
    name?: string;
    safeUntil?: string;
    shop?: BackendOrgRef | null;
  } | null;
  charity?: { id?: string; name?: string; address?: string; userId?: string } | null;
}

export interface BackendPricingLog {
  id: string;
  itemId: string;
  oldPrice: number;
  newPrice: number;
  discountPercentage: number;
  changedAt?: string;
  createdAt?: string;
  item?: {
    id?: string;
    name?: string;
    shop?: { name?: string } | null;
  } | null;
}

const BN_TO_AREA: Record<string, Area> = {
  মিরপুর: 'Mirpur',
  পল্লবী: 'Pallabi',
  উত্তরা: 'Uttara',
  ধানমন্ডি: 'Dhanmondi',
  গুলশান: 'Gulshan',
  বনানী: 'Banani',
  মোহাম্মদপুর: 'Mohammadpur',
  বসুন্ধরা: 'Bashundhara',
  বাড্ডা: 'Badda',
  মতিঝিল: 'Motijheel',
};

const AREA_TO_BN: Record<Area, string> = {
  Mirpur: 'মিরপুর',
  Pallabi: 'পল্লবী',
  Uttara: 'উত্তরা',
  Dhanmondi: 'ধানমন্ডি',
  Gulshan: 'গুলশান',
  Banani: 'বনানী',
  Mohammadpur: 'মোহাম্মদপুর',
  Bashundhara: 'বসুন্ধরা',
  Badda: 'বাড্ডা',
  Motijheel: 'মতিঝিল',
};

const BN_TO_CATEGORY: Record<string, FoodCategory> = {
  'ভাত ও বিরিয়ানি': 'Rice & Biryani',
  বেকারি: 'Bakery',
  'ফাস্ট ফুড': 'Fast Food',
  স্ন্যাকস: 'Snacks',
  মিষ্টি: 'Desserts',
  পানীয়: 'Beverages',
  অন্যান্য: 'Snacks',
};

const CATEGORY_TO_BN: Record<FoodCategory, string> = {
  'Rice & Biryani': 'ভাত ও বিরিয়ানি',
  Bakery: 'বেকারি',
  'Fast Food': 'ফাস্ট ফুড',
  Snacks: 'স্ন্যাকস',
  Desserts: 'মিষ্টি',
  Beverages: 'পানীয়',
};

export function toFrontendRole(role: BackendUser['role']): UserRole {
  switch (role) {
    case 'shop':
      return 'RESTAURANT';
    case 'charity':
      return 'NGO';
    case 'admin':
      return 'ADMIN';
    default:
      return 'CUSTOMER';
  }
}

export function toBackendRole(
  role: Exclude<UserRole, 'ADMIN'>
): 'customer' | 'shop' | 'charity' {
  switch (role) {
    case 'RESTAURANT':
      return 'shop';
    case 'NGO':
      return 'charity';
    default:
      return 'customer';
  }
}

export function toFrontendArea(raw?: string | null): Area {
  const clean = (raw || '').trim();
  if (clean in BN_TO_AREA) return BN_TO_AREA[clean];
  const matched = AREAS.find((a) => a.toLowerCase() === clean.toLowerCase());
  return matched ?? 'Dhanmondi';
}

export function toBackendAreaName(area: Area): string {
  return AREA_TO_BN[area] || area;
}

export function toFrontendCategory(raw?: string | null): FoodCategory {
  const clean = (raw || '').trim();
  if (clean in BN_TO_CATEGORY) return BN_TO_CATEGORY[clean];
  return 'Snacks';
}

export function toBackendCategory(cat: FoodCategory): string {
  return CATEGORY_TO_BN[cat] || 'অন্যান্য';
}

export function mapBackendUser(raw: BackendUser): User {
  const frontendRole = toFrontendRole(raw.role);
  const org = raw.shop ?? raw.charity ?? null;
  const rawAreaName = org?.area?.name ?? raw.area?.name ?? '';
  const verified =
    frontendRole === 'RESTAURANT'
      ? raw.shop?.status === 'approved'
      : frontendRole === 'NGO'
        ? raw.charity?.status === 'approved'
        : true;
  const status: UserStatus = raw.status === 'suspended' ? 'SUSPENDED' : 'ACTIVE';

  return {
    id: raw.id,
    name: org?.name ?? raw.name,
    email: raw.email,
    phone: raw.phone ?? '',
    role: frontendRole,
    area: toFrontendArea(rawAreaName),
    address: org?.address,
    orgId: org?.id,
    registrationNo: org?.registrationNo,
    emailVerified: Boolean(raw.emailVerifiedAt),
    verified,
    status,
    createdAt: raw.createdAt ?? new Date().toISOString(),
  };
}

export function mapBackendItem(raw: BackendItem): FoodItem {
  const discount =
    raw.discountPercentage ??
    (raw.basePrice > 0
      ? Math.max(0, Math.round(((raw.basePrice - raw.currentPrice) / raw.basePrice) * 100))
      : 0);

  return {
    id: raw.id,
    restaurantId: raw.shop?.id ?? raw.shopId,
    restaurantName: raw.shop?.name ?? 'EcoBite Partner Kitchen',
    restaurantAddress: raw.shop?.address ?? '',
    area: toFrontendArea(raw.shop?.area?.name),
    name: raw.name,
    category: toFrontendCategory(raw.category),
    description: raw.description ?? '',
    imageUrl: raw.imageUrl || '/images/foods/rice-biryani-1.jpg',
    allergens: raw.allergens ?? [],
    isSurpriseBag: Boolean(raw.isSurpriseBag),
    madeAt: raw.madeAt,
    safeUntil: raw.safeUntil,
    shopPhone: raw.shop?.phone,
    priceAvailable: raw.priceAvailable,
    priceSchedule: raw.schedule,
    originalPrice: raw.basePrice,
    minPrice: raw.minPrice,
    currentPrice: raw.currentPrice,
    discountPercent: discount,
    quantity: raw.qty,
    closingTime: raw.closesAt,
    createdAt: raw.createdAt ?? new Date().toISOString(),
  };
}

export function mapReservationStatus(status: BackendReservation['status']): OrderStatus {
  switch (status) {
    case 'picked_up':
      return 'COMPLETED';
    case 'cancelled':
      return 'CANCELLED';
    case 'expired':
      return 'EXPIRED';
    default:
      return 'CONFIRMED';
  }
}

export function mapBackendReservation(raw: BackendReservation): Order {
  return {
    id: raw.id,
    foodId: raw.item?.id ?? raw.itemId,
    foodName: raw.item?.name ?? 'Surplus Meal',
    restaurantId: raw.shop?.id ?? raw.shopId,
    restaurantName: raw.shop?.name ?? 'Partner Kitchen',
    restaurantAddress: raw.shop?.address ?? '',
    area: toFrontendArea(raw.shop?.area?.name),
    customerId: raw.customerId,
    customerName: raw.customer?.name ?? 'Customer',
    quantity: raw.qty,
    unitPriceSnapshot: raw.unitPrice,
    totalPrice: raw.unitPrice * raw.qty,
    pickupCode: raw.pickupCode,
    status: mapReservationStatus(raw.status),
    closingTime: raw.item?.closesAt ?? raw.expiresAt,
    createdAt: raw.createdAt,
    completedAt: raw.pickedUpAt ?? undefined,
  };
}

export function mapDonationStatus(status: BackendDonation['status']): DonationStatus {
  switch (status) {
    case 'accepted':
      return 'ACCEPTED';
    case 'collected':
      return 'RECEIVED';
    case 'pending':
      return 'PENDING';
    default:
      return 'EXPIRED';
  }
}

export function mapBackendDonation(raw: BackendDonation): Donation {
  const status = mapDonationStatus(raw.status);
  return {
    id: raw.id,
    foodId: raw.itemId,
    foodName: raw.item?.name ?? 'Surplus Meal',
    restaurantId: raw.item?.shop?.id ?? '',
    restaurantName: raw.item?.shop?.name ?? 'Partner Kitchen',
    restaurantAddress: raw.item?.shop?.address ?? '',
    area: toFrontendArea(raw.item?.shop?.area?.name),
    quantity: raw.qty,
    safeUntil: raw.collectBy ?? raw.item?.safeUntil ?? raw.createdAt,
    status,
    acceptedByNgoId:
      status === 'ACCEPTED' || status === 'RECEIVED'
        ? (raw.charity?.userId ?? raw.charity?.id ?? raw.charityId)
        : undefined,
    acceptedByNgoName:
      status === 'ACCEPTED' || status === 'RECEIVED' ? raw.charity?.name : undefined,
    rejectedByNgoIds: [],
    createdAt: raw.createdAt,
    receivedAt: raw.collectedAt ?? undefined,
    receivedSignature: raw.collectorSignature ?? undefined,
    receiptNumber: raw.receiptNumber ?? undefined,
  };
}

export function mapBackendPricingLog(raw: BackendPricingLog): PricingLog {
  return {
    id: raw.id,
    foodId: raw.itemId,
    foodName: raw.item?.name ?? 'Meal',
    restaurantName: raw.item?.shop?.name ?? 'Partner Kitchen',
    oldPrice: raw.oldPrice,
    newPrice: raw.newPrice,
    discountPercent: raw.discountPercentage,
    timestamp: raw.changedAt ?? raw.createdAt ?? new Date().toISOString(),
    reason: 'Dynamic markdown tick',
  };
}
