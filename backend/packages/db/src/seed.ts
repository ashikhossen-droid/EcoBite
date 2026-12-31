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

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@ecobite.local';
  const adminPassword = process.env.ADMIN_PASSWORD || (process.env.NODE_ENV === 'production' ? '' : 'DemoAdmin#Local');
  if (!adminPassword) throw new Error('ADMIN_PASSWORD is required in production');
  const pwHash = await bcrypt.hash(adminPassword, 12);
  const demoHash = await bcrypt.hash(process.env.DEMO_PASSWORD || 'DemoUser#Local', 12);

  // 1. Areas
  const areas = new Map<string, string>();
  for (const name of AREAS) {
    const a = await prisma.area.upsert({ where: { name }, update: {}, create: { name } });
    areas.set(name, a.id);
  }
  const dhanmondi = areas.get('ধানমন্ডি')!;
  const mirpur = areas.get('মিরপুর')!;
  const uttara = areas.get('উত্তরা')!;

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

  // 3. Shops (2 approved, 1 pending)
  const shopDefs = [
    { email: 'shop1@ecobite.local', phone: '01700000011', owner: 'করিম মিয়া', name: 'ধানমন্ডি বিরিয়ানি হাউস', areaId: dhanmondi, status: OrgStatus.approved },
    { email: 'shop2@ecobite.local', phone: '01700000012', owner: 'রহিম উদ্দিন', name: 'মিরপুর বেকারি কর্নার', areaId: mirpur, status: OrgStatus.approved },
    { email: 'shop3@ecobite.local', phone: '01700000013', owner: 'সালমা বেগম', name: 'উত্তরা স্ন্যাকস জোন', areaId: uttara, status: OrgStatus.pending },
  ];
  const shopIds: string[] = [];
  for (const s of shopDefs) {
    const owner = await prisma.user.upsert({
      where: { email: s.email },
      update: {},
      create: { name: s.owner, email: s.email, phone: s.phone, passwordHash: demoHash, role: Role.shop, areaId: s.areaId, emailVerifiedAt: now() },
    });
    const shop = await prisma.shop.upsert({
      where: { ownerId: owner.id },
      update: { status: s.status },
      create: { ownerId: owner.id, name: s.name, address: 'রোড ৪, ব্লক বি', phone: s.phone, areaId: s.areaId, status: s.status },
    });
    shopIds.push(shop.id);
  }

  // 4. Charities (2 approved)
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

  // 6. Demo Items (closing in 4h, 2.5h, 1.5h, 40m, Surprise Bag, donation-ready)
  const t = now();
  const itemDefs = [
    { id: 'seed-item-4h', shopId: shopIds[0], name: 'চিকেন বিরিয়ানি (ফুল)', cat: 'ভাত ও বিরিয়ানি', base: 250, min: 120, qty: 10, closeIn: 240, safePlus: 120, bag: false },
    { id: 'seed-item-25h', shopId: shopIds[0], name: 'কাচ্চি বিরিয়ানি বক্স', cat: 'ভাত ও বিরিয়ানি', base: 320, min: 150, qty: 8, closeIn: 150, safePlus: 120, bag: false },
    { id: 'seed-item-15h', shopId: shopIds[1], name: 'চকলেট কেক স্লাইস', cat: 'বেকারি', base: 140, min: 70, qty: 12, closeIn: 90, safePlus: 180, bag: false },
    { id: 'seed-item-40m', shopId: shopIds[1], name: 'চিকেন প্যাটিস ও রোল', cat: 'স্ন্যাকস', base: 100, min: 50, qty: 6, closeIn: 40, safePlus: 120, bag: false },
    { id: 'seed-item-bag', shopId: shopIds[1], name: 'সারপ্রাইজ বেকারি ব্যাগ', cat: 'বেকারি', base: 300, min: 120, qty: 5, closeIn: 100, safePlus: 180, bag: true },
    { id: 'seed-item-donate', shopId: shopIds[0], name: 'সবজি খিচুড়ি প্যাক', cat: 'ভাত ও বিরিয়ানি', base: 120, min: 60, qty: 15, closeIn: 5, safePlus: 120, bag: false },
  ];

  for (const it of itemDefs) {
    const closesAt = addMin(t, it.closeIn);
    await prisma.item.upsert({
      where: { id: it.id },
      update: { closesAt, safeUntil: addMin(closesAt, it.safePlus), status: ItemStatus.active, qty: it.qty, priceVerifiedAt: t, nextChangeAt: addMin(t, 30) },
      create: {
        id: it.id,
        shopId: it.shopId,
        name: it.name,
        description: it.bag ? 'আজকের তাজা মিশ্র বেকারি আইটেম থাকতে পারে।' : 'তাজা তৈরি খাবার, দ্রুত সংগ্রহ করুন।',
        category: it.cat,
        allergens: ['গম'],
        isSurpriseBag: it.bag,
        basePrice: it.base,
        minPrice: it.min,
        currentPrice: it.base,
        discountPercentage: 0,
        priceVerifiedAt: t,
        nextChangeAt: addMin(t, 30),
        initialQty: it.qty,
        qty: it.qty,
        madeAt: addMin(t, -60),
        closesAt,
        safeUntil: addMin(closesAt, it.safePlus),
        status: ItemStatus.active,
      },
    });
  }

  // Seed 3 completed pickups for Trusted customer (idempotent via fixed IDs)
  for (let i = 1; i <= 3; i++) {
    await prisma.reservation.upsert({
      where: { id: `seed-res-trusted-${i}` },
      update: {},
      create: {
        id: `seed-res-trusted-${i}`,
        itemId: 'seed-item-4h',
        shopId: shopIds[0],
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

  console.log('Seed completed cleanly.');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
