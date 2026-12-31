export type UserRole = 'CUSTOMER' | 'RESTAURANT' | 'NGO' | 'ADMIN';
export type UserStatus = 'ACTIVE' | 'SUSPENDED';

export const AREAS = [
  'Mirpur',
  'Pallabi',
  'Uttara',
  'Dhanmondi',
  'Gulshan',
  'Banani',
  'Mohammadpur',
  'Bashundhara',
  'Badda',
  'Motijheel',
] as const;
export type Area = (typeof AREAS)[number];
export type AreaFilter = Area | 'All Areas';

export const CATEGORIES = [
  'Rice & Biryani',
  'Bakery',
  'Fast Food',
  'Snacks',
  'Desserts',
  'Beverages',
] as const;
export type FoodCategory = (typeof CATEGORIES)[number];

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  area: Area;
  address?: string;
  orgId?: string;
  registrationNo?: string;
  emailVerified?: boolean;
  verified: boolean;
  status: UserStatus;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface RegisterPayload {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: Exclude<UserRole, 'ADMIN'>;
  area: Area;
  address?: string;
  orgName?: string;
  registrationNo?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export type DietaryTag = 'halal' | 'veg' | 'spicy';

export interface FoodItem {
  id: string;
  restaurantId: string;
  restaurantName: string;
  restaurantAddress: string;
  area: Area;
  name: string;
  nameBn?: string;
  category: FoodCategory;
  description: string;
  descriptionBn?: string;
  imageUrl: string;
  imageGallery?: string[];
  allergens?: string[];
  dietaryTags?: DietaryTag[];
  isSurpriseBag?: boolean;
  madeAt?: string;
  safeUntil?: string;
  shopPhone?: string;
  priceAvailable?: boolean;
  priceSchedule?: { discount: number; price: number; at: string }[];
  originalPrice: number;
  minPrice: number;
  currentPrice: number;
  discountPercent: number;
  quantity: number;
  closingTime: string;
  createdAt: string;
}

export interface FoodFilterParams {
  area?: string;
  category?: string;
  search?: string;
  sort?: 'highest_discount' | 'lowest_price' | 'closing_soon';
}

export interface FoodFormPayload {
  name: string;
  category: FoodCategory;
  description?: string;
  originalPrice: number;
  minPrice: number;
  quantity: number;
  closingTime: string;
  area: Area;
  imageUrl?: string;
  isSurpriseBag?: boolean;
  allergens?: string[];
  madeAt?: string;
  safeUntil?: string;
}

export interface PricingLog {
  id: string;
  foodId: string;
  foodName: string;
  restaurantName: string;
  oldPrice: number;
  newPrice: number;
  discountPercent: number;
  timestamp: string;
  reason: string;
}

export type OrderStatus = 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'EXPIRED';

export interface Order {
  id: string;
  foodId: string;
  foodName: string;
  restaurantId: string;
  restaurantName: string;
  restaurantAddress: string;
  area: Area;
  customerId: string;
  customerName: string;
  quantity: number;
  unitPriceSnapshot: number;
  totalPrice: number;
  pickupCode?: string;
  status: OrderStatus;
  alternateCollector?: string;
  closingTime: string;
  createdAt: string;
  completedAt?: string;
}

export interface CreateOrderPayload {
  food_id: string;
  quantity: number;
  expected_unit_price: number;
}

export type DonationStatus = 'PENDING' | 'ACCEPTED' | 'RECEIVED' | 'EXPIRED';

export interface Donation {
  id: string;
  foodId: string;
  foodName: string;
  restaurantId: string;
  restaurantName: string;
  restaurantAddress: string;
  area: Area;
  quantity: number;
  safeUntil: string;
  status: DonationStatus;
  acceptedByNgoId?: string;
  acceptedByNgoName?: string;
  rejectedByNgoIds: string[];
  createdAt: string;
  receivedAt?: string;
  receivedSignature?: string;
  receiptNumber?: string;
}

export interface CreateDonationPayload {
  foodId: string;
  quantity: number;
  safeUntil: string;
}

export interface PublicStats {
  mealsSaved: number;
  moneySavedBdt: number;
  activeRestaurants: number;
  partnerNgos: number;
}

export interface RestaurantStats {
  totalOrders: number;
  activeListings: number;
  revenue: number;
  mealsSaved: number;
}

export interface NgoStats {
  availableCount: number;
  acceptedCount: number;
  receivedCount: number;
  mealsDistributed: number;
}

export interface AdminStats {
  totalUsers: number;
  verifiedRestaurants: number;
  verifiedNgos: number;
  totalOrders: number;
  completedDonations: number;
}

export interface ApiErrorBody {
  message: string;
  errors?: Record<string, string>;
}
