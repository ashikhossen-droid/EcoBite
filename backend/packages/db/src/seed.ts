import bcrypt from 'bcrypt';
import { prisma, Role, OrgStatus, ItemStatus, ReservationStatus } from './index.js';

const AREAS = [
  'ধানমন্ডি',
  'মিরপুর',
  'পল্লবী',
  'উত্তরা',
  'মোহাম্মদপুর',
  'গুলশান',
  'বনানী',
  'বসুন্ধরা',
  'বাড্ডা',
  'মতিঝিল',
];

const now = () => new Date();
const addMin = (d: Date, m: number) => new Date(d.getTime() + m * 60_000);

function priceFor(base: number, min: number, closeInMin: number) {
  const discount =
    closeInMin > 240 ? 0 :
    closeInMin > 120 ? 20 :
    closeInMin > 60 ? 35 :
    closeInMin > 30 ? 50 : 60;
  const price = Math.max(min, Math.floor((base * (100 - discount)) / 100 + 0.5));
  return { discount, price };
}

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@ecobite.local';
  const adminPassword = process.env.ADMIN_PASSWORD || (process.env.NODE_ENV === 'production' ? '' : 'DemoAdmin#Local');
  if (!adminPassword) throw new Error('ADMIN_PASSWORD is required in production');
  const pwHash = await bcrypt.hash(adminPassword, 12);
  const demoHash = await bcrypt.hash(process.env.DEMO_PASSWORD || 'DemoUser#Local', 12);

  // 1. All 10 Areas
  const areas = new Map<string, string>();
  for (const name of AREAS) {
    const a = await prisma.area.upsert({ where: { name }, update: {}, create: { name } });
    areas.set(name, a.id);
  }

  // 2. Admin
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: 'EcoBite Admin',
      email: adminEmail,
      phone: '01700000001',
      passwordHash: pwHash,
      role: Role.admin,
      emailVerifiedAt: now(),
    },
  });

  // 3. 10 Approved Shops (one in EVERY Thana) + 1 Pending Shop for Admin Approvals
  const shopDefs = [
    { email: 'shop1@ecobite.local', phone: '01700000011', owner: 'করিম মিয়া', name: 'ধানমন্ডি বিরিয়ানি হাউস', area: 'ধানমন্ডি', addr: 'রোড ৯/এ, ধানমন্ডি', status: OrgStatus.approved },
    { email: 'shop2@ecobite.local', phone: '01700000012', owner: 'রহিম উদ্দিন', name: 'মিরপুর বেকারি কর্নার', area: 'মিরপুর', addr: 'সেকশন ১০, মিরপুর', status: OrgStatus.approved },
    { email: 'shop4@ecobite.local', phone: '01700000014', owner: 'তানভীর আহমেদ', name: 'পল্লবী হেরিটেজ কিচেন', area: 'পল্লবী', addr: 'ব্লক ডি, পল্লবী', status: OrgStatus.approved },
    { email: 'shop5@ecobite.local', phone: '01700000015', owner: 'ফারহানা ইসলাম', name: 'উত্তরা কিচেন ও ক্যাফে', area: 'উত্তরা', addr: 'সেক্টর ৭, উত্তরা', status: OrgStatus.approved },
    { email: 'shop6@ecobite.local', phone: '01700000016', owner: 'মাহমুদ হাসান', name: 'মোহাম্মদপুর স্পাইস হাউস', area: 'মোহাম্মদপুর', addr: 'তাজমহল রোড, মোহাম্মদপুর', status: OrgStatus.approved },
    { email: 'shop7@ecobite.local', phone: '01700000017', owner: 'নুসরাত জাহান', name: 'গুলশান আর্টিসান বেকারি', area: 'গুলশান', addr: 'গুলশান ২ সার্কেল', status: OrgStatus.approved },
    { email: 'shop8@ecobite.local', phone: '01700000018', owner: 'রাফি চৌধুরী', name: 'বনানী গ্রিল ও বার্গার', area: 'বনানী', addr: 'রোড ১১, বনানী', status: OrgStatus.approved },
    { email: 'shop9@ecobite.local', phone: '01700000019', owner: 'আরিফ রহমান', name: 'বসুন্ধরা ক্যাফে লাউঞ্জ', area: 'বসুন্ধরা', addr: 'ব্লক সি, ভাটারা', status: OrgStatus.approved },
    { email: 'shop10@ecobite.local', phone: '01700000020', owner: 'শাকিল হোসেন', name: 'বাড্ডা ফ্রেশ বাইটস', area: 'বাড্ডা', addr: 'উত্তর বাড্ডা মেইন রোড', status: OrgStatus.approved },
    { email: 'shop11@ecobite.local', phone: '01700000023', owner: 'জাহিদুল আলম', name: 'মতিঝিল ক্লাসিক মিষ্টি ও বেকারি', area: 'মতিঝিল', addr: 'দিলকুশা বাণিজ্যিক এলাকা', status: OrgStatus.approved },
    { email: 'shop3@ecobite.local', phone: '01700000013', owner: 'সালমা বেগম', name: 'উত্তরা স্ন্যাকস জোন', area: 'উত্তরা', addr: 'সেক্টর ৩, উত্তরা', status: OrgStatus.pending },
  ];

  const shopByArea = new Map<string, string>();
  for (const s of shopDefs) {
    const areaId = areas.get(s.area)!;
    const owner = await prisma.user.upsert({
      where: { email: s.email },
      update: {},
      create: { name: s.owner, email: s.email, phone: s.phone, passwordHash: demoHash, role: Role.shop, areaId, emailVerifiedAt: now() },
    });
    const shop = await prisma.shop.upsert({
      where: { ownerId: owner.id },
      update: { status: s.status, areaId, name: s.name, address: s.addr },
      create: { ownerId: owner.id, name: s.name, address: s.addr, phone: s.phone, areaId, status: s.status },
    });
    if (s.status === OrgStatus.approved) {
      shopByArea.set(s.area, shop.id);
    }
  }

  // 4. Charities (2 approved)
  const dhanmondi = areas.get('ধানমন্ডি')!;
  const mirpur = areas.get('মিরপুর')!;
  const charityDefs = [
    { email: 'charity1@ecobite.local', phone: '01700000021', user: 'আশা ফাউন্ডেশন', name: 'আশা খাদ্য ব্যাংক', reg: 'REG-DH-101', areaId: dhanmondi },
    { email: 'charity2@ecobite.local', phone: '01700000022', user: 'মানবতা ট্রাস্ট', name: 'মানবতা কিচেন', reg: 'REG-DH-102', areaId: mirpur },
  ];
  for (const c of charityDefs) {
    const u = await prisma.user.upsert({
      where: { email: c.email },
      update: {},
      create: { name: c.user, email: c.email, phone: c.phone, passwordHash: demoHash, role: Role.charity, areaId: c.areaId, emailVerifiedAt: now() },
    });
    await prisma.charity.upsert({
      where: { userId: u.id },
      update: { status: OrgStatus.approved },
      create: { userId: u.id, name: c.name, registrationNo: c.reg, address: 'সেক্টর ১, ঢাকা', areaId: c.areaId, status: OrgStatus.approved },
    });
  }

  // 5. Customers (New, Trusted, Limited)
  const custDefs = [
    { email: 'new@ecobite.local', phone: '01700000031', name: 'নতুন ক্রেতা' },
    { email: 'trusted@ecobite.local', phone: '01700000032', name: 'বিশ্বস্ত ক্রেতা' },
    { email: 'limited@ecobite.local', phone: '01700000033', name: 'সীমিত ক্রেতা' },
  ];
  const custIds: string[] = [];
  for (const c of custDefs) {
    const u = await prisma.user.upsert({
      where: { email: c.email },
      update: {},
      create: { name: c.name, email: c.email, phone: c.phone, passwordHash: demoHash, role: Role.customer, areaId: dhanmondi, emailVerifiedAt: now() },
    });
    custIds.push(u.id);
  }

  // 6. 30 Live Food Items — EVERY Thana (3 each) & EVERY Category (5 each) covered!
  const t = now();
  const itemDefs = [
    // ধানমন্ডি
    { id: 'seed-item-4h', area: 'ধানমন্ডি', name: 'চিকেন বিরিয়ানি (ফুল)', cat: 'ভাত ও বিরিয়ানি', img: '/images/foods/rice-biryani-1.jpg', base: 250, min: 100, qty: 10, closeIn: 200, bag: false },
    { id: 'seed-item-25h', area: 'ধানমন্ডি', name: 'কাচ্চি বিরিয়ানি বক্স', cat: 'ভাত ও বিরিয়ানি', img: '/images/foods/rice-biryani-2.jpg', base: 320, min: 120, qty: 8, closeIn: 55, bag: false },
    { id: 'seed-item-donate', area: 'ধানমন্ডি', name: 'সবজি খিচুড়ি প্যাক', cat: 'ভাত ও বিরিয়ানি', img: '/images/foods/rice-biryani-2.jpg', base: 140, min: 60, qty: 15, closeIn: 25, bag: false },

    // মিরপুর
    { id: 'seed-item-15h', area: 'মিরপুর', name: 'চকলেট কেক স্লাইস', cat: 'বেকারি', img: '/images/foods/bakery-2.jpg', base: 160, min: 70, qty: 12, closeIn: 95, bag: false },
    { id: 'seed-item-40m', area: 'মিরপুর', name: 'চিকেন প্যাটিস ও রোল', cat: 'স্ন্যাকস', img: '/images/foods/snacks-1.jpg', base: 110, min: 45, qty: 9, closeIn: 40, bag: false },
    { id: 'seed-item-bag', area: 'মিরপুর', name: 'সারপ্রাইজ বেকারি ব্যাগ', cat: 'বেকারি', img: '/images/foods/bakery-1.jpg', base: 300, min: 120, qty: 6, closeIn: 110, bag: true },

    // পল্লবী
    { id: 'seed-pl-1', area: 'পল্লবী', name: 'মোরগ পোলাও স্পেশাল', cat: 'ভাত ও বিরিয়ানি', img: '/images/foods/rice-biryani-2.jpg', base: 260, min: 110, qty: 7, closeIn: 85, bag: false },
    { id: 'seed-pl-2', area: 'পল্লবী', name: 'তাজা মিল্ক ব্রেড ও বান', cat: 'বেকারি', img: '/images/foods/bakery-1.jpg', base: 180, min: 80, qty: 9, closeIn: 190, bag: false },
    { id: 'seed-pl-3', area: 'পল্লবী', name: 'ক্রিসপি সিঙ্গারা প্যাক', cat: 'স্ন্যাকস', img: '/images/foods/snacks-2.jpg', base: 100, min: 40, qty: 14, closeIn: 50, bag: false },

    // উত্তরা
    { id: 'seed-ut-1', area: 'উত্তরা', name: 'ডাবল স্ম্যাশ বার্গার', cat: 'ফাস্ট ফুড', img: '/images/foods/fast-food-1.jpg', base: 340, min: 150, qty: 6, closeIn: 75, bag: false },
    { id: 'seed-ut-2', area: 'উত্তরা', name: 'মাটির হাঁড়ির মিষ্টি দই', cat: 'মিষ্টি', img: '/images/foods/desserts-2.jpg', base: 240, min: 100, qty: 8, closeIn: 210, bag: false },
    { id: 'seed-ut-3', area: 'উত্তরা', name: 'আইসড ক্যারামেল লাটে', cat: 'পানীয়', img: '/images/foods/beverages-1.jpg', base: 220, min: 90, qty: 10, closeIn: 140, bag: false },

    // মোহাম্মদপুর
    { id: 'seed-mh-1', area: 'মোহাম্মদপুর', name: 'গরম চিকেন তেহারি', cat: 'ভাত ও বিরিয়ানি', img: '/images/foods/rice-biryani-1.jpg', base: 220, min: 95, qty: 11, closeIn: 45, bag: false },
    { id: 'seed-mh-2', area: 'মোহাম্মদপুর', name: 'স্প্রিং রোল কম্বো', cat: 'স্ন্যাকস', img: '/images/foods/snacks-1.jpg', base: 160, min: 65, qty: 8, closeIn: 105, bag: false },
    { id: 'seed-mh-3', area: 'মোহাম্মদপুর', name: 'স্ট্রবেরি মোহিতো', cat: 'পানীয়', img: '/images/foods/beverages-2.jpg', base: 180, min: 75, qty: 12, closeIn: 170, bag: false },

    // গুলশান
    { id: 'seed-gl-1', area: 'গুলশান', name: 'বাটার ক্রসাঁ ও মাফিন বক্স', cat: 'বেকারি', img: '/images/foods/bakery-1.jpg', base: 380, min: 160, qty: 5, closeIn: 65, bag: true },
    { id: 'seed-gl-2', area: 'গুলশান', name: 'চকোলেট ফাজ ব্রাউনি', cat: 'মিষ্টি', img: '/images/foods/desserts-1.jpg', base: 280, min: 120, qty: 7, closeIn: 155, bag: false },
    { id: 'seed-gl-3', area: 'গুলশান', name: 'ম্যাংগো ফ্রেশ স্মুদি', cat: 'পানীয়', img: '/images/foods/beverages-1.jpg', base: 260, min: 110, qty: 6, closeIn: 28, bag: false },

    // বনানী
    { id: 'seed-bn-1', area: 'বনানী', name: 'উড-ফায়ারড মার্গেরিটা পিৎজা', cat: 'ফাস্ট ফুড', img: '/images/foods/fast-food-2.jpg', base: 520, min: 220, qty: 4, closeIn: 80, bag: false },
    { id: 'seed-bn-2', area: 'বনানী', name: 'চিকেন টিক্কা পিৎজা স্লাইস', cat: 'ফাস্ট ফুড', img: '/images/foods/fast-food-2.jpg', base: 280, min: 115, qty: 9, closeIn: 35, bag: false },
    { id: 'seed-bn-3', area: 'বনানী', name: 'লেমন-মিন্ট কুলার', cat: 'পানীয়', img: '/images/foods/beverages-2.jpg', base: 160, min: 70, qty: 11, closeIn: 130, bag: false },

    // বসুন্ধরা (ভাটারা থানা)
    { id: 'seed-bs-1', area: 'বসুন্ধরা', name: 'চিজ বার্গার ও ফ্রাই কম্বো', cat: 'ফাস্ট ফুড', img: '/images/foods/fast-food-1.jpg', base: 360, min: 150, qty: 6, closeIn: 90, bag: false },
    { id: 'seed-bs-2', area: 'বসুন্ধরা', name: 'চকোলেট এক্লেয়ার ও ড্যানিশ', cat: 'বেকারি', img: '/images/foods/bakery-2.jpg', base: 290, min: 120, qty: 8, closeIn: 195, bag: false },
    { id: 'seed-bs-3', area: 'বসুন্ধরা', name: 'রসমালাই কাপ প্যাক', cat: 'মিষ্টি', img: '/images/foods/desserts-2.jpg', base: 310, min: 130, qty: 5, closeIn: 1560, bag: false },

    // বাড্ডা
    { id: 'seed-bd-1', area: 'বাড্ডা', name: 'ক্রিসপি স্ন্যাকস প্ল্যাটার', cat: 'স্ন্যাকস', img: '/images/foods/snacks-2.jpg', base: 190, min: 80, qty: 10, closeIn: 70, bag: true },
    { id: 'seed-bd-2', area: 'বাড্ডা', name: 'ক্লাসিক চিকেন বার্গার', cat: 'ফাস্ট ফুড', img: '/images/foods/fast-food-1.jpg', base: 240, min: 100, qty: 8, closeIn: 165, bag: false },
    { id: 'seed-bd-3', area: 'বাড্ডা', name: 'ফ্রেশ আমের জুস প্যাক', cat: 'পানীয়', img: '/images/foods/beverages-1.jpg', base: 150, min: 65, qty: 12, closeIn: 1560, bag: false },

    // মতিঝিল
    { id: 'seed-mj-1', area: 'মতিঝিল', name: 'বগুড়ার মিষ্টি দই (৫০০ গ্রাম)', cat: 'মিষ্টি', img: '/images/foods/desserts-2.jpg', base: 260, min: 110, qty: 9, closeIn: 115, bag: false },
    { id: 'seed-mj-2', area: 'মতিঝিল', name: 'ডার্ক চকোলেট ব্রাউনি বক্স', cat: 'মিষ্টি', img: '/images/foods/desserts-1.jpg', base: 320, min: 135, qty: 6, closeIn: 52, bag: false },
    { id: 'seed-mj-3', area: 'মতিঝিল', name: 'অফিস স্ন্যাকস সারপ্রাইজ ব্যাগ', cat: 'স্ন্যাকস', img: '/images/foods/snacks-1.jpg', base: 220, min: 90, qty: 10, closeIn: 1500, bag: true },
  ];

  for (const it of itemDefs) {
    const shopId = shopByArea.get(it.area)!;
    const closesAt = addMin(t, it.closeIn);
    const { discount, price } = priceFor(it.base, it.min, it.closeIn);
    await prisma.item.upsert({
      where: { id: it.id },
      update: {
        shopId,
        name: it.name,
        category: it.cat,
        imageUrl: it.img,
        basePrice: it.base,
        minPrice: it.min,
        currentPrice: price,
        discountPercentage: discount,
        closesAt,
        safeUntil: addMin(closesAt, 180),
        status: ItemStatus.active,
        qty: it.qty,
        isSurpriseBag: it.bag,
        priceVerifiedAt: t,
        nextChangeAt: addMin(t, 30),
      },
      create: {
        id: it.id,
        shopId,
        name: it.name,
        description: it.bag ? 'আজকের তাজা মিশ্র খাবারের সারপ্রাইজ প্যাক।' : 'তাজা তৈরি খাবার, দ্রুত সংগ্রহ করুন।',
        category: it.cat,
        imageUrl: it.img,
        allergens: ['গম'],
        isSurpriseBag: it.bag,
        basePrice: it.base,
        minPrice: it.min,
        currentPrice: price,
        discountPercentage: discount,
        priceVerifiedAt: t,
        nextChangeAt: addMin(t, 30),
        initialQty: it.qty,
        qty: it.qty,
        madeAt: addMin(t, -60),
        closesAt,
        safeUntil: addMin(closesAt, 180),
        status: ItemStatus.active,
      },
    });
  }

  // Seed 3 completed pickups for Trusted customer (idempotent via fixed IDs)
  const firstShop = shopByArea.get('ধানমন্ডি')!;
  for (let i = 1; i <= 3; i++) {
    await prisma.reservation.upsert({
      where: { id: `seed-res-trusted-${i}` },
      update: {},
      create: {
        id: `seed-res-trusted-${i}`,
        itemId: 'seed-item-4h',
        shopId: firstShop,
        customerId: custIds[1],
        qty: 1,
        unitPrice: 200,
        codeHash: `seed-hash-${i}`,
        codeEncrypted: 'seed-enc',
        status: ReservationStatus.picked_up,
        expiresAt: addMin(t, -60 * i),
        pickedUpAt: addMin(t, -60 * i - 10),
      },
    });
  }

  console.log('Seed completed cleanly (10 approved shops, 30 live items across all 10 areas & 6 categories).');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
