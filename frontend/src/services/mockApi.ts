import {
  AdminStats,
  AuthResponse,
  CreateDonationPayload,
  CreateOrderPayload,
  Donation,
  FoodFilterParams,
  FoodFormPayload,
  FoodItem,
  LoginPayload,
  NgoStats,
  Order,
  PricingLog,
  PublicStats,
  RegisterPayload,
  RestaurantStats,
  User,
  UserStatus,
} from '../types';
import { getFoodDescription, getFoodDetailsExtras, getFoodTitle } from '../utils/dishLocalization';
import { translateArea } from '../utils/i18n';
import { calculateDynamicPrice } from '../utils/pricing';
import { ApiServiceError, getStoredToken } from './api';
import { loadMockDb, MockDatabase, MockUserRecord, resetMockDb, saveMockDb } from './mockData';

let mockDelayMs = 120;

export function setMockDelayMs(ms: number): void {
  mockDelayMs = Math.max(0, ms);
}

async function delay(): Promise<void> {
  if (mockDelayMs <= 0) return;
  await new Promise((resolve) => window.setTimeout(resolve, mockDelayMs));
}

function toPublicUser(record: MockUserRecord): User {
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    phone: record.phone,
    role: record.role,
    area: record.area,
    address: record.address,
    verified: record.verified,
    status: record.status,
    createdAt: record.createdAt,
  };
}

function omitPickupCode(order: Order): Order {
  return {
    id: order.id,
    foodId: order.foodId,
    foodName: order.foodName,
    restaurantId: order.restaurantId,
    restaurantName: order.restaurantName,
    restaurantAddress: order.restaurantAddress,
    area: order.area,
    customerId: order.customerId,
    customerName: order.customerName,
    quantity: order.quantity,
    unitPriceSnapshot: order.unitPriceSnapshot,
    totalPrice: order.totalPrice,
    status: order.status,
    closingTime: order.closingTime,
    createdAt: order.createdAt,
    completedAt: order.completedAt,
  };
}

function syncDynamicPricingAndStatuses(db: MockDatabase, nowMs: number = Date.now()): boolean {
  let mutated = false;

  db.foods.forEach((food) => {
    const res = calculateDynamicPrice(food.originalPrice, food.minPrice, food.closingTime, nowMs);
    if (res.currentPrice !== food.currentPrice) {
      db.pricingLogs.unshift({
        id: `plog-${String(nowMs)}-${food.id}`,
        foodId: food.id,
        foodName: food.name,
        restaurantName: food.restaurantName,
        oldPrice: food.currentPrice,
        newPrice: res.currentPrice,
        discountPercent: res.actualDiscountPercent,
        timestamp: new Date(nowMs).toISOString(),
        reason: res.reason,
      });
      food.currentPrice = res.currentPrice;
      food.discountPercent = res.actualDiscountPercent;
      mutated = true;
    } else if (res.actualDiscountPercent !== food.discountPercent) {
      food.discountPercent = res.actualDiscountPercent;
      mutated = true;
    }
  });

  db.orders.forEach((order) => {
    if (order.status === 'CONFIRMED') {
      const closingMs = new Date(order.closingTime).getTime();
      if (!Number.isNaN(closingMs) && closingMs <= nowMs) {
        order.status = 'EXPIRED';
        mutated = true;
      }
    }
  });

  db.donations.forEach((don) => {
    if (don.status === 'PENDING') {
      const safeMs = new Date(don.safeUntil).getTime();
      if (!Number.isNaN(safeMs) && safeMs <= nowMs) {
        don.status = 'EXPIRED';
        mutated = true;
      }
    }
  });

  return mutated;
}

function requireUser(db: MockDatabase, tokenOverride?: string | null): MockUserRecord {
  const token = tokenOverride ?? getStoredToken();
  if (!token) {
    throw new ApiServiceError(401, 'Authentication required.');
  }
  const userId = db.tokens[token];
  const user = db.users.find((u) => u.id === userId);
  if (!user) {
    throw new ApiServiceError(401, 'Your session has expired. Please log in again.');
  }
  if (user.status === 'SUSPENDED') {
    throw new ApiServiceError(403, 'This account has been suspended.');
  }
  return user;
}

function generateUniquePickupCode(db: MockDatabase): string {
  const activeCodes = new Set(
    db.orders
      .filter((o) => o.status === 'CONFIRMED' && o.pickupCode)
      .map((o) => o.pickupCode)
  );
  for (let i = 0; i < 50; i++) {
    const candidate = String(Math.floor(100000 + Math.random() * 900000));
    if (!activeCodes.has(candidate)) {
      return candidate;
    }
  }
  return String(Date.now()).slice(-6);
}

export const mockApi = {
  reset(): void {
    resetMockDb();
  },

  async register(payload: RegisterPayload): Promise<AuthResponse> {
    await delay();
    const db = loadMockDb();
    const normalizedEmail = payload.email.trim().toLowerCase();

    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      throw new ApiServiceError(409, 'An account with this email already exists.', {
        email: 'Email is already registered.',
      });
    }

    const newUser: MockUserRecord = {
      id: `user-${String(Date.now())}`,
      name: payload.name.trim(),
      email: normalizedEmail,
      phone: payload.phone.trim(),
      password: payload.password,
      role: payload.role,
      area: payload.area,
      address: payload.address?.trim() || `${payload.area}, Dhaka`,
      verified: payload.role === 'CUSTOMER',
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };

    const token = `mock-token-${newUser.id}-${String(Date.now())}`;
    db.users.push(newUser);
    db.tokens[token] = newUser.id;
    saveMockDb(db);

    return { token, user: toPublicUser(newUser) };
  },

  async login(payload: LoginPayload): Promise<AuthResponse> {
    await delay();
    const db = loadMockDb();
    const normalizedEmail = payload.email.trim().toLowerCase();
    const user = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);

    if (!user || user.password !== payload.password) {
      throw new ApiServiceError(401, 'Invalid email or password.');
    }
    if (user.status === 'SUSPENDED') {
      throw new ApiServiceError(403, 'Your account is suspended. Contact EcoBite admin.');
    }

    const token = `mock-token-${user.id}-${String(Date.now())}`;
    db.tokens[token] = user.id;
    saveMockDb(db);

    return { token, user: toPublicUser(user) };
  },

  async getMe(tokenOverride?: string | null): Promise<User> {
    await delay();
    const db = loadMockDb();
    const user = requireUser(db, tokenOverride);
    return toPublicUser(user);
  },

  async listFoods(filters: FoodFilterParams = {}): Promise<FoodItem[]> {
    await delay();
    const nowMs = Date.now();
    const db = loadMockDb(nowMs);
    if (syncDynamicPricingAndStatuses(db, nowMs)) {
      saveMockDb(db);
    }

    const verifiedRestaurantIds = new Set(
      db.users
        .filter((u) => u.role === 'RESTAURANT' && u.verified && u.status === 'ACTIVE')
        .map((u) => u.id)
    );

    let list = db.foods.filter((f) => verifiedRestaurantIds.has(f.restaurantId));

    if (filters.area && filters.area !== 'All Areas') {
      list = list.filter((f) => f.area === filters.area);
    }
    if (filters.category && filters.category !== 'All Categories') {
      list = list.filter((f) => f.category === filters.category);
    }
    if (filters.search?.trim()) {
      const term = filters.search.trim().toLowerCase();
      list = list.filter((f) => {
        const titleBn = getFoodTitle(f, 'bn').toLowerCase();
        const descBn = getFoodDescription(f, 'bn').toLowerCase();
        const areaBn = translateArea(f.area, 'bn').toLowerCase();
        return (
          f.name.toLowerCase().includes(term) ||
          titleBn.includes(term) ||
          descBn.includes(term) ||
          f.restaurantName.toLowerCase().includes(term) ||
          f.area.toLowerCase().includes(term) ||
          areaBn.includes(term)
        );
      });
    }

    const isLive = (f: FoodItem) => f.quantity > 0 && new Date(f.closingTime).getTime() > nowMs;

    list = [...list].sort((a, b) => {
      const aLive = isLive(a);
      const bLive = isLive(b);
      if (aLive !== bLive) return aLive ? -1 : 1;

      switch (filters.sort) {
        case 'lowest_price':
          return a.currentPrice - b.currentPrice;
        case 'closing_soon':
          return new Date(a.closingTime).getTime() - new Date(b.closingTime).getTime();
        case 'highest_discount':
        default:
          return b.discountPercent - a.discountPercent;
      }
    });

    return list;
  },

  async getFoodById(id: string): Promise<FoodItem> {
    await delay();
    const nowMs = Date.now();
    const db = loadMockDb(nowMs);
    if (syncDynamicPricingAndStatuses(db, nowMs)) {
      saveMockDb(db);
    }
    const food = db.foods.find((f) => f.id === id);
    if (!food) {
      throw new ApiServiceError(404, 'Food listing not found.');
    }
    return { ...food };
  },

  async createOrder(payload: CreateOrderPayload, tokenOverride?: string | null): Promise<Order> {
    await delay();
    const nowMs = Date.now();
    const db = loadMockDb(nowMs);
    syncDynamicPricingAndStatuses(db, nowMs);

    const customer = requireUser(db, tokenOverride);
    if (customer.role !== 'CUSTOMER') {
      throw new ApiServiceError(403, 'Only customers can reserve surplus food.');
    }

    const food = db.foods.find((f) => f.id === payload.food_id);
    if (!food) {
      throw new ApiServiceError(404, 'Food listing not found.');
    }

    const closingMs = new Date(food.closingTime).getTime();
    if (Number.isNaN(closingMs) || closingMs <= nowMs) {
      saveMockDb(db);
      throw new ApiServiceError(400, 'Pickup window has expired for this listing.');
    }

    if (food.quantity <= 0 || payload.quantity > food.quantity) {
      saveMockDb(db);
      throw new ApiServiceError(409, 'Requested quantity is no longer available.');
    }

    if (payload.quantity < 1) {
      throw new ApiServiceError(400, 'Quantity must be at least 1.');
    }

    if (food.currentPrice !== payload.expected_unit_price) {
      saveMockDb(db);
      throw new ApiServiceError(
        409,
        `Price updated to ৳${String(food.currentPrice)}. Please confirm the new price.`,
        { expected_unit_price: String(food.currentPrice) }
      );
    }

    food.quantity -= payload.quantity;
    const pickupCode = generateUniquePickupCode(db);
    const order: Order = {
      id: `order-${String(nowMs)}`,
      foodId: food.id,
      foodName: food.name,
      restaurantId: food.restaurantId,
      restaurantName: food.restaurantName,
      restaurantAddress: food.restaurantAddress,
      area: food.area,
      customerId: customer.id,
      customerName: customer.name,
      quantity: payload.quantity,
      unitPriceSnapshot: food.currentPrice,
      totalPrice: food.currentPrice * payload.quantity,
      pickupCode,
      status: 'CONFIRMED',
      closingTime: food.closingTime,
      createdAt: new Date(nowMs).toISOString(),
    };

    db.orders.unshift(order);
    saveMockDb(db);
    return { ...order };
  },

  async getMyOrders(tokenOverride?: string | null): Promise<Order[]> {
    await delay();
    const nowMs = Date.now();
    const db = loadMockDb(nowMs);
    if (syncDynamicPricingAndStatuses(db, nowMs)) {
      saveMockDb(db);
    }
    const customer = requireUser(db, tokenOverride);
    if (customer.role !== 'CUSTOMER') {
      throw new ApiServiceError(403, 'Customer access required.');
    }
    return db.orders.filter((o) => o.customerId === customer.id).map((o) => ({ ...o }));
  },

  async cancelOrder(orderId: string, tokenOverride?: string | null): Promise<Order> {
    await delay();
    const nowMs = Date.now();
    const db = loadMockDb(nowMs);
    syncDynamicPricingAndStatuses(db, nowMs);

    const customer = requireUser(db, tokenOverride);
    const order = db.orders.find((o) => o.id === orderId);
    if (!order || order.customerId !== customer.id) {
      throw new ApiServiceError(404, 'Order not found.');
    }

    if (order.status !== 'CONFIRMED') {
      saveMockDb(db);
      throw new ApiServiceError(400, 'Only confirmed orders can be cancelled.');
    }

    if (new Date(order.closingTime).getTime() <= nowMs) {
      order.status = 'EXPIRED';
      saveMockDb(db);
      throw new ApiServiceError(400, 'Cannot cancel an order after closing time.');
    }

    order.status = 'CANCELLED';
    const food = db.foods.find((f) => f.id === order.foodId);
    if (food) {
      food.quantity += order.quantity;
    }

    saveMockDb(db);
    return { ...order };
  },

  async getRestaurantStats(tokenOverride?: string | null): Promise<RestaurantStats> {
    await delay();
    const nowMs = Date.now();
    const db = loadMockDb(nowMs);
    if (syncDynamicPricingAndStatuses(db, nowMs)) {
      saveMockDb(db);
    }
    const rest = requireUser(db, tokenOverride);
    if (rest.role !== 'RESTAURANT') {
      throw new ApiServiceError(403, 'Restaurant access required.');
    }

    const myOrders = db.orders.filter((o) => o.restaurantId === rest.id);
    const completedOrders = myOrders.filter((o) => o.status === 'COMPLETED');
    const activeListings = db.foods.filter(
      (f) => f.restaurantId === rest.id && f.quantity > 0 && new Date(f.closingTime).getTime() > nowMs
    ).length;

    const donatedMeals = db.donations
      .filter((d) => d.restaurantId === rest.id && d.status === 'RECEIVED')
      .reduce((acc, d) => acc + d.quantity, 0);

    return {
      totalOrders: myOrders.length,
      activeListings,
      revenue: completedOrders.reduce((acc, o) => acc + o.totalPrice, 0),
      mealsSaved: completedOrders.reduce((acc, o) => acc + o.quantity, 0) + donatedMeals,
    };
  },

  async getRestaurantFoods(tokenOverride?: string | null): Promise<FoodItem[]> {
    await delay();
    const nowMs = Date.now();
    const db = loadMockDb(nowMs);
    if (syncDynamicPricingAndStatuses(db, nowMs)) {
      saveMockDb(db);
    }
    const rest = requireUser(db, tokenOverride);
    if (rest.role !== 'RESTAURANT') {
      throw new ApiServiceError(403, 'Restaurant access required.');
    }
    return db.foods.filter((f) => f.restaurantId === rest.id).map((f) => ({ ...f }));
  },

  async addRestaurantFood(payload: FoodFormPayload, tokenOverride?: string | null): Promise<FoodItem> {
    await delay();
    const nowMs = Date.now();
    const db = loadMockDb(nowMs);
    const rest = requireUser(db, tokenOverride);
    if (rest.role !== 'RESTAURANT') {
      throw new ApiServiceError(403, 'Restaurant access required.');
    }
    if (!rest.verified) {
      throw new ApiServiceError(403, 'Your restaurant must be verified before publishing listings.');
    }

    const priced = calculateDynamicPrice(
      payload.originalPrice,
      payload.minPrice,
      payload.closingTime,
      nowMs
    );

    const fallbackImg = getFoodDetailsExtras({
      id: `food-${String(nowMs)}`,
      category: payload.category,
      imageUrl: '',
    }).imageGallery[0] ?? '/images/foods/rice-biryani-1.jpg';

    const newFood: FoodItem = {
      id: `food-${String(nowMs)}`,
      restaurantId: rest.id,
      restaurantName: rest.name,
      restaurantAddress: rest.address || `${payload.area}, Dhaka`,
      area: payload.area,
      name: payload.name.trim(),
      category: payload.category,
      description: payload.description?.trim() || '',
      imageUrl: payload.imageUrl?.trim() || fallbackImg,
      originalPrice: Math.round(payload.originalPrice),
      minPrice: Math.round(payload.minPrice),
      currentPrice: priced.currentPrice,
      discountPercent: priced.actualDiscountPercent,
      quantity: payload.quantity,
      closingTime: new Date(payload.closingTime).toISOString(),
      createdAt: new Date(nowMs).toISOString(),
    };

    db.foods.unshift(newFood);
    saveMockDb(db);
    return { ...newFood };
  },

  async updateRestaurantFood(
    foodId: string,
    payload: FoodFormPayload,
    tokenOverride?: string | null
  ): Promise<FoodItem> {
    await delay();
    const nowMs = Date.now();
    const db = loadMockDb(nowMs);
    const rest = requireUser(db, tokenOverride);
    if (rest.role !== 'RESTAURANT') {
      throw new ApiServiceError(403, 'Restaurant access required.');
    }

    const food = db.foods.find((f) => f.id === foodId && f.restaurantId === rest.id);
    if (!food) {
      throw new ApiServiceError(404, 'Food listing not found.');
    }

    const oldPrice = food.currentPrice;
    const priced = calculateDynamicPrice(
      payload.originalPrice,
      payload.minPrice,
      payload.closingTime,
      nowMs
    );

    food.name = payload.name.trim();
    food.category = payload.category;
    food.description = payload.description?.trim() || '';
    food.imageUrl = payload.imageUrl?.trim() || '';
    food.originalPrice = Math.round(payload.originalPrice);
    food.minPrice = Math.round(payload.minPrice);
    food.currentPrice = priced.currentPrice;
    food.discountPercent = priced.actualDiscountPercent;
    food.quantity = payload.quantity;
    food.area = payload.area;
    food.closingTime = new Date(payload.closingTime).toISOString();

    if (oldPrice !== food.currentPrice) {
      db.pricingLogs.unshift({
        id: `plog-${String(nowMs)}-${food.id}`,
        foodId: food.id,
        foodName: food.name,
        restaurantName: food.restaurantName,
        oldPrice,
        newPrice: food.currentPrice,
        discountPercent: food.discountPercent,
        timestamp: new Date(nowMs).toISOString(),
        reason: 'Listing updated by restaurant',
      });
    }

    saveMockDb(db);
    return { ...food };
  },

  async deleteRestaurantFood(foodId: string, tokenOverride?: string | null): Promise<void> {
    await delay();
    const nowMs = Date.now();
    const db = loadMockDb(nowMs);
    syncDynamicPricingAndStatuses(db, nowMs);

    const rest = requireUser(db, tokenOverride);
    if (rest.role !== 'RESTAURANT') {
      throw new ApiServiceError(403, 'Restaurant access required.');
    }

    const index = db.foods.findIndex((f) => f.id === foodId && f.restaurantId === rest.id);
    if (index === -1) {
      throw new ApiServiceError(404, 'Food listing not found.');
    }

    const hasActiveOrders = db.orders.some(
      (o) => o.foodId === foodId && o.status === 'CONFIRMED'
    );
    if (hasActiveOrders) {
      throw new ApiServiceError(409, 'Cannot delete a listing with active confirmed orders.');
    }

    db.foods.splice(index, 1);
    saveMockDb(db);
  },

  async getRestaurantOrders(tokenOverride?: string | null): Promise<Order[]> {
    await delay();
    const nowMs = Date.now();
    const db = loadMockDb(nowMs);
    if (syncDynamicPricingAndStatuses(db, nowMs)) {
      saveMockDb(db);
    }
    const rest = requireUser(db, tokenOverride);
    if (rest.role !== 'RESTAURANT') {
      throw new ApiServiceError(403, 'Restaurant access required.');
    }

    // Restaurant never sees customer pickup codes in its own order list.
    return db.orders
      .filter((o) => o.restaurantId === rest.id)
      .map(omitPickupCode);
  },

  async verifyPickupCode(code: string, tokenOverride?: string | null): Promise<Order> {
    await delay();
    const nowMs = Date.now();
    const db = loadMockDb(nowMs);
    syncDynamicPricingAndStatuses(db, nowMs);

    const rest = requireUser(db, tokenOverride);
    if (rest.role !== 'RESTAURANT') {
      throw new ApiServiceError(403, 'Restaurant access required.');
    }

    const cleanCode = code.trim();
    const order = db.orders.find(
      (o) => o.restaurantId === rest.id && o.pickupCode === cleanCode
    );

    if (!order) {
      saveMockDb(db);
      throw new ApiServiceError(404, 'Invalid pickup code for this restaurant.');
    }

    if (order.status !== 'CONFIRMED') {
      saveMockDb(db);
      throw new ApiServiceError(409, `Order cannot be completed (status: ${order.status}).`);
    }

    order.status = 'COMPLETED';
    order.completedAt = new Date(nowMs).toISOString();
    saveMockDb(db);

    return omitPickupCode(order);
  },

  async getRestaurantDonations(tokenOverride?: string | null): Promise<Donation[]> {
    await delay();
    const nowMs = Date.now();
    const db = loadMockDb(nowMs);
    if (syncDynamicPricingAndStatuses(db, nowMs)) {
      saveMockDb(db);
    }
    const rest = requireUser(db, tokenOverride);
    if (rest.role !== 'RESTAURANT') {
      throw new ApiServiceError(403, 'Restaurant access required.');
    }
    return db.donations.filter((d) => d.restaurantId === rest.id).map((d) => ({ ...d }));
  },

  async createRestaurantDonation(
    payload: CreateDonationPayload,
    tokenOverride?: string | null
  ): Promise<Donation> {
    await delay();
    const nowMs = Date.now();
    const db = loadMockDb(nowMs);
    syncDynamicPricingAndStatuses(db, nowMs);

    const rest = requireUser(db, tokenOverride);
    if (rest.role !== 'RESTAURANT') {
      throw new ApiServiceError(403, 'Restaurant access required.');
    }
    if (!rest.verified) {
      throw new ApiServiceError(403, 'Your restaurant must be verified to create donations.');
    }

    const food = db.foods.find((f) => f.id === payload.foodId && f.restaurantId === rest.id);
    if (!food) {
      throw new ApiServiceError(404, 'Food listing not found.');
    }

    if (payload.quantity < 1 || payload.quantity > food.quantity) {
      throw new ApiServiceError(400, 'Donation quantity exceeds remaining stock.');
    }

    const safeUntilMs = new Date(payload.safeUntil).getTime();
    if (Number.isNaN(safeUntilMs) || safeUntilMs <= nowMs) {
      throw new ApiServiceError(400, 'Safe until time must be in the future.');
    }

    food.quantity -= payload.quantity;

    const donation: Donation = {
      id: `don-${String(nowMs)}`,
      foodId: food.id,
      foodName: food.name,
      restaurantId: rest.id,
      restaurantName: rest.name,
      restaurantAddress: food.restaurantAddress,
      area: food.area,
      quantity: payload.quantity,
      safeUntil: new Date(payload.safeUntil).toISOString(),
      status: 'PENDING',
      rejectedByNgoIds: [],
      createdAt: new Date(nowMs).toISOString(),
    };

    db.donations.unshift(donation);
    saveMockDb(db);
    return { ...donation };
  },

  async getNgoDonations(statusFilter?: string, tokenOverride?: string | null): Promise<Donation[]> {
    await delay();
    const nowMs = Date.now();
    const db = loadMockDb(nowMs);
    if (syncDynamicPricingAndStatuses(db, nowMs)) {
      saveMockDb(db);
    }

    const ngo = requireUser(db, tokenOverride);
    if (ngo.role !== 'NGO') {
      throw new ApiServiceError(403, 'NGO access required.');
    }

    let list = db.donations.filter(
      (d) =>
        d.area === ngo.area &&
        !d.rejectedByNgoIds.includes(ngo.id) &&
        (d.status === 'PENDING' || d.status === 'EXPIRED' || d.acceptedByNgoId === ngo.id)
    );

    if (statusFilter === 'AVAILABLE') {
      list = list.filter((d) => d.status === 'PENDING');
    } else if (statusFilter === 'ACCEPTED') {
      list = list.filter((d) => d.status === 'ACCEPTED' && d.acceptedByNgoId === ngo.id);
    } else if (statusFilter === 'HISTORY') {
      list = list.filter(
        (d) => (d.status === 'RECEIVED' && d.acceptedByNgoId === ngo.id) || d.status === 'EXPIRED'
      );
    } else if (statusFilter) {
      list = list.filter((d) => d.status === statusFilter);
    }

    return list.map((d) => ({ ...d }));
  },

  async acceptNgoDonation(donationId: string, tokenOverride?: string | null): Promise<Donation> {
    await delay();
    const nowMs = Date.now();
    const db = loadMockDb(nowMs);
    syncDynamicPricingAndStatuses(db, nowMs);

    const ngo = requireUser(db, tokenOverride);
    if (ngo.role !== 'NGO') {
      throw new ApiServiceError(403, 'NGO access required.');
    }
    if (!ngo.verified) {
      throw new ApiServiceError(403, 'Your NGO must be verified before accepting donations.');
    }

    const don = db.donations.find((d) => d.id === donationId && d.area === ngo.area);
    if (!don) {
      throw new ApiServiceError(404, 'Donation not found in your area.');
    }
    if (don.status !== 'PENDING') {
      saveMockDb(db);
      throw new ApiServiceError(409, `Donation is already ${don.status.toLowerCase()}.`);
    }

    don.status = 'ACCEPTED';
    don.acceptedByNgoId = ngo.id;
    don.acceptedByNgoName = ngo.name;
    saveMockDb(db);
    return { ...don };
  },

  async rejectNgoDonation(donationId: string, tokenOverride?: string | null): Promise<void> {
    await delay();
    const db = loadMockDb();
    const ngo = requireUser(db, tokenOverride);
    if (ngo.role !== 'NGO') {
      throw new ApiServiceError(403, 'NGO access required.');
    }

    const don = db.donations.find((d) => d.id === donationId);
    if (!don) {
      throw new ApiServiceError(404, 'Donation not found.');
    }
    if (!don.rejectedByNgoIds.includes(ngo.id)) {
      don.rejectedByNgoIds.push(ngo.id);
    }
    saveMockDb(db);
  },

  async receiveNgoDonation(donationId: string, tokenOverride?: string | null): Promise<Donation> {
    await delay();
    const nowMs = Date.now();
    const db = loadMockDb(nowMs);
    const ngo = requireUser(db, tokenOverride);
    if (ngo.role !== 'NGO') {
      throw new ApiServiceError(403, 'NGO access required.');
    }

    const don = db.donations.find(
      (d) => d.id === donationId && d.acceptedByNgoId === ngo.id
    );
    if (!don) {
      throw new ApiServiceError(404, 'Accepted donation not found.');
    }
    if (don.status !== 'ACCEPTED') {
      throw new ApiServiceError(409, 'Only accepted donations can be marked as received.');
    }

    don.status = 'RECEIVED';
    don.receivedAt = new Date(nowMs).toISOString();
    saveMockDb(db);
    return { ...don };
  },

  async getNgoStats(tokenOverride?: string | null): Promise<NgoStats> {
    await delay();
    const nowMs = Date.now();
    const db = loadMockDb(nowMs);
    if (syncDynamicPricingAndStatuses(db, nowMs)) {
      saveMockDb(db);
    }
    const ngo = requireUser(db, tokenOverride);
    if (ngo.role !== 'NGO') {
      throw new ApiServiceError(403, 'NGO access required.');
    }

    const areaDonations = db.donations.filter(
      (d) => d.area === ngo.area && !d.rejectedByNgoIds.includes(ngo.id)
    );
    const received = db.donations.filter(
      (d) => d.acceptedByNgoId === ngo.id && d.status === 'RECEIVED'
    );

    return {
      availableCount: areaDonations.filter((d) => d.status === 'PENDING').length,
      acceptedCount: db.donations.filter(
        (d) => d.acceptedByNgoId === ngo.id && d.status === 'ACCEPTED'
      ).length,
      receivedCount: received.length,
      mealsDistributed: received.reduce((acc, d) => acc + d.quantity, 0),
    };
  },

  async getAdminStats(tokenOverride?: string | null): Promise<AdminStats> {
    await delay();
    const nowMs = Date.now();
    const db = loadMockDb(nowMs);
    if (syncDynamicPricingAndStatuses(db, nowMs)) {
      saveMockDb(db);
    }
    const admin = requireUser(db, tokenOverride);
    if (admin.role !== 'ADMIN') {
      throw new ApiServiceError(403, 'Admin access required.');
    }

    return {
      totalUsers: db.users.length,
      verifiedRestaurants: db.users.filter((u) => u.role === 'RESTAURANT' && u.verified).length,
      verifiedNgos: db.users.filter((u) => u.role === 'NGO' && u.verified).length,
      totalOrders: db.orders.length,
      completedDonations: db.donations.filter((d) => d.status === 'RECEIVED').length,
    };
  },

  async getAdminVerifications(tokenOverride?: string | null): Promise<User[]> {
    await delay();
    const db = loadMockDb();
    const admin = requireUser(db, tokenOverride);
    if (admin.role !== 'ADMIN') {
      throw new ApiServiceError(403, 'Admin access required.');
    }
    return db.users
      .filter((u) => (u.role === 'RESTAURANT' || u.role === 'NGO') && !u.verified)
      .map(toPublicUser);
  },

  async verifyUser(userId: string, tokenOverride?: string | null): Promise<User> {
    await delay();
    const db = loadMockDb();
    const admin = requireUser(db, tokenOverride);
    if (admin.role !== 'ADMIN') {
      throw new ApiServiceError(403, 'Admin access required.');
    }

    const target = db.users.find((u) => u.id === userId);
    if (!target) {
      throw new ApiServiceError(404, 'User not found.');
    }
    target.verified = true;
    saveMockDb(db);
    return toPublicUser(target);
  },

  async getAdminUsers(tokenOverride?: string | null): Promise<User[]> {
    await delay();
    const db = loadMockDb();
    const admin = requireUser(db, tokenOverride);
    if (admin.role !== 'ADMIN') {
      throw new ApiServiceError(403, 'Admin access required.');
    }
    return db.users.map(toPublicUser);
  },

  async updateUserStatus(
    userId: string,
    status: UserStatus,
    tokenOverride?: string | null
  ): Promise<User> {
    await delay();
    const db = loadMockDb();
    const admin = requireUser(db, tokenOverride);
    if (admin.role !== 'ADMIN') {
      throw new ApiServiceError(403, 'Admin access required.');
    }
    if (admin.id === userId && status === 'SUSPENDED') {
      throw new ApiServiceError(400, 'Admin cannot suspend their own account.');
    }

    const target = db.users.find((u) => u.id === userId);
    if (!target) {
      throw new ApiServiceError(404, 'User not found.');
    }
    target.status = status;
    saveMockDb(db);
    return toPublicUser(target);
  },

  async getAdminOrders(tokenOverride?: string | null): Promise<Order[]> {
    await delay();
    const nowMs = Date.now();
    const db = loadMockDb(nowMs);
    if (syncDynamicPricingAndStatuses(db, nowMs)) {
      saveMockDb(db);
    }
    const admin = requireUser(db, tokenOverride);
    if (admin.role !== 'ADMIN') {
      throw new ApiServiceError(403, 'Admin access required.');
    }
    return db.orders.map((o) => ({ ...o }));
  },

  async getAdminDonations(tokenOverride?: string | null): Promise<Donation[]> {
    await delay();
    const nowMs = Date.now();
    const db = loadMockDb(nowMs);
    if (syncDynamicPricingAndStatuses(db, nowMs)) {
      saveMockDb(db);
    }
    const admin = requireUser(db, tokenOverride);
    if (admin.role !== 'ADMIN') {
      throw new ApiServiceError(403, 'Admin access required.');
    }
    return db.donations.map((d) => ({ ...d }));
  },

  async getAdminPricingLogs(tokenOverride?: string | null): Promise<PricingLog[]> {
    await delay();
    const nowMs = Date.now();
    const db = loadMockDb(nowMs);
    if (syncDynamicPricingAndStatuses(db, nowMs)) {
      saveMockDb(db);
    }
    const admin = requireUser(db, tokenOverride);
    if (admin.role !== 'ADMIN') {
      throw new ApiServiceError(403, 'Admin access required.');
    }
    return db.pricingLogs.map((l) => ({ ...l }));
  },

  async getPublicStats(): Promise<PublicStats> {
    await delay();
    const nowMs = Date.now();
    const db = loadMockDb(nowMs);
    if (syncDynamicPricingAndStatuses(db, nowMs)) {
      saveMockDb(db);
    }

    const completedOrders = db.orders.filter((o) => o.status === 'COMPLETED');
    const receivedDonations = db.donations.filter((d) => d.status === 'RECEIVED');

    const orderMeals = completedOrders.reduce((acc, o) => acc + o.quantity, 0);
    const donationMeals = receivedDonations.reduce((acc, d) => acc + d.quantity, 0);

    const moneySavedBdt = completedOrders.reduce((acc, o) => {
      const food = db.foods.find((f) => f.id === o.foodId);
      const original = food ? food.originalPrice : o.unitPriceSnapshot;
      return acc + Math.max(0, (original - o.unitPriceSnapshot) * o.quantity);
    }, 0);

    return {
      mealsSaved: 1240 + orderMeals + donationMeals,
      moneySavedBdt: 98500 + moneySavedBdt,
      activeRestaurants: db.users.filter((u) => u.role === 'RESTAURANT' && u.verified).length,
      partnerNgos: db.users.filter((u) => u.role === 'NGO' && u.verified).length,
    };
  },
};
