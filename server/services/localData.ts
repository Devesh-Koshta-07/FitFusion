import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  SEEDED_STOREFRONT_PRODUCTS,
  SEEDED_STOREFRONT_REVIEWS,
  buildProductSlug,
  type StorefrontNutritionHighlight,
} from '@shared/storefront';
import { findUserById as findDevStoreUserById } from './devStore';

const STORE_DIRECTORY = path.resolve(process.cwd(), '.data');
const STORE_FILE = path.join(STORE_DIRECTORY, 'local-app-store.json');
const SEED_TIMESTAMP = '2026-01-01T00:00:00.000Z';
const DEFAULT_ACCENT = '#CCFF00';

export interface LocalMembershipPlan {
  _id: string;
  name: string;
  priceMonthly: number;
  priceAnnual: number;
  features: string[];
  colorAccent: string;
  trialDays: number;
  maxFreezeDays: number;
  isFeatured: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LocalMembership {
  _id: string;
  userId: string;
  planId: string;
  status: 'active' | 'frozen' | 'expired' | 'cancelled' | 'trial';
  startDate: string;
  endDate: string;
  billingCycle: 'monthly' | 'annual';
  autoRenew: boolean;
  freezeDaysUsed: number;
  paymentId?: string;
  cancelledAt?: string;
  cancelReason?: string;
  freezeStartDate?: string;
  freezeEndDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LocalProduct {
  _id: string;
  slug: string;
  name: string;
  brand?: string;
  description: string;
  shortDescription: string;
  category: string;
  price: number;
  compareAtPrice?: number;
  images: string[];
  variants: Array<{ name: string; options: string[] }>;
  stock: number;
  sku: string;
  rating: number;
  reviewCount: number;
  isActive: boolean;
  tags: string[];
  subscriptionAvailable: boolean;
  unitLabel?: string;
  origin?: string;
  highlights: string[];
  nutritionHighlights: StorefrontNutritionHighlight[];
  createdAt: string;
  updatedAt: string;
}

export interface LocalOrder {
  _id: string;
  userId: string;
  items: Array<{ productId: string; name: string; price: number; quantity: number; variant?: string }>;
  subtotal: number;
  discount: number;
  total: number;
  status: 'placed' | 'packed' | 'shipped' | 'delivered' | 'cancelled';
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded';
  paymentId?: string;
  shippingAddress: {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    pincode: string;
    lat?: number;
    lng?: number;
  };
  couponCode?: string;
  estimatedDelivery?: string;
  deliveredAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LocalReview {
  _id: string;
  userId: string;
  productId: string;
  orderId?: string;
  authorName: string;
  rating: number;
  text: string;
  isVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LocalAttendance {
  _id: string;
  userId: string;
  checkedInAt: string;
  method: 'qr_scan' | 'manual' | 'admin_override';
  deviceLat?: number;
  deviceLng?: number;
  isFlagged: boolean;
  flagReason?: string;
  qrToken?: string;
  createdAt: string;
  updatedAt: string;
}

interface LocalStore {
  membershipPlans: LocalMembershipPlan[];
  memberships: LocalMembership[];
  products: LocalProduct[];
  orders: LocalOrder[];
  attendance: LocalAttendance[];
  reviews: LocalReview[];
}

let writeQueue: Promise<unknown> = Promise.resolve();

function now() {
  return new Date().toISOString();
}

function clonePlan(plan: LocalMembershipPlan) {
  return { ...plan, features: [...plan.features] };
}

function cloneMembership(membership: LocalMembership) {
  return { ...membership };
}

function cloneProduct(product: LocalProduct) {
  return {
    ...product,
    images: [...product.images],
    tags: [...product.tags],
    highlights: [...product.highlights],
    nutritionHighlights: product.nutritionHighlights.map((item) => ({ ...item })),
    variants: product.variants.map((variant) => ({ name: variant.name, options: [...variant.options] })),
  };
}

function cloneOrder(order: LocalOrder) {
  return {
    ...order,
    items: order.items.map((item) => ({ ...item })),
    shippingAddress: { ...order.shippingAddress },
  };
}

function cloneAttendance(attendance: LocalAttendance) {
  return { ...attendance };
}

function cloneReview(review: LocalReview) {
  return { ...review };
}

function defaultPlans(): LocalMembershipPlan[] {
  return [
    {
      _id: 'plan-basic',
      name: 'Starter',
      priceMonthly: 1499,
      priceAnnual: 14999,
      features: ['Gym access', 'Locker access', 'Attendance tracking'],
      colorAccent: '#7DD3FC',
      trialDays: 0,
      maxFreezeDays: 7,
      isFeatured: false,
      isActive: true,
      createdAt: SEED_TIMESTAMP,
      updatedAt: SEED_TIMESTAMP,
    },
    {
      _id: 'plan-pro',
      name: 'Pro',
      priceMonthly: 2499,
      priceAnnual: 23999,
      features: ['AI workout plans', 'Nutrition dashboard', 'Priority support'],
      colorAccent: DEFAULT_ACCENT,
      trialDays: 0,
      maxFreezeDays: 14,
      isFeatured: true,
      isActive: true,
      createdAt: SEED_TIMESTAMP,
      updatedAt: SEED_TIMESTAMP,
    },
    {
      _id: 'plan-elite',
      name: 'Elite',
      priceMonthly: 3999,
      priceAnnual: 37999,
      features: ['Trainer check-ins', 'Recovery room access', 'Shop discounts'],
      colorAccent: '#F59E0B',
      trialDays: 0,
      maxFreezeDays: 21,
      isFeatured: false,
      isActive: true,
      createdAt: SEED_TIMESTAMP,
      updatedAt: SEED_TIMESTAMP,
    },
  ];
}

function defaultProducts(): LocalProduct[] {
  return SEEDED_STOREFRONT_PRODUCTS.map((product) => ({
    ...product,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  }));
}

function defaultReviews(): LocalReview[] {
  return SEEDED_STOREFRONT_REVIEWS.map((review) => ({
    _id: review._id,
    userId: 'seed-reviewer',
    productId: review.productId,
    orderId: undefined,
    authorName: review.authorName,
    rating: review.rating,
    text: review.text,
    isVerified: review.isVerified,
    createdAt: review.createdAt,
    updatedAt: review.createdAt,
  }));
}

function normalizeProduct(product: Partial<LocalProduct> & { _id: string; name: string }, index = 0): LocalProduct {
  const fallbackTimestamp = product.createdAt || SEED_TIMESTAMP;
  return {
    _id: product._id,
    slug: String(product.slug || buildProductSlug(product.name || `product-${index + 1}`)).trim(),
    name: String(product.name || 'Untitled product').trim(),
    brand: product.brand ? String(product.brand).trim() : undefined,
    description: String(product.description || product.shortDescription || 'No description provided.').trim(),
    shortDescription: String(product.shortDescription || product.description || '').trim(),
    category: String(product.category || 'pantry').trim(),
    price: Number(product.price || 0),
    compareAtPrice: product.compareAtPrice !== undefined ? Number(product.compareAtPrice) : undefined,
    images: Array.isArray(product.images) ? product.images.map(String) : [],
    variants: Array.isArray(product.variants)
      ? product.variants.map((variant) => ({
          name: String(variant.name || 'Option').trim(),
          options: Array.isArray(variant.options) ? variant.options.map(String) : [],
        }))
      : [],
    stock: Number(product.stock || 0),
    sku: String(product.sku || `SKU-${index + 1}`).trim(),
    rating: Number(product.rating || 0),
    reviewCount: Number(product.reviewCount || 0),
    isActive: product.isActive !== false,
    tags: Array.isArray(product.tags) ? product.tags.map(String) : [],
    subscriptionAvailable: Boolean(product.subscriptionAvailable),
    unitLabel: product.unitLabel ? String(product.unitLabel).trim() : undefined,
    origin: product.origin ? String(product.origin).trim() : undefined,
    highlights: Array.isArray(product.highlights) ? product.highlights.map(String) : [],
    nutritionHighlights: Array.isArray(product.nutritionHighlights)
      ? product.nutritionHighlights.map((item) => ({
          label: String(item.label || '').trim(),
          value: String(item.value || '').trim(),
        }))
      : [],
    createdAt: fallbackTimestamp,
    updatedAt: product.updatedAt || fallbackTimestamp,
  };
}

function normalizeReview(review: Partial<LocalReview> & { _id: string; productId: string }, index = 0): LocalReview {
  const createdAt = review.createdAt || SEED_TIMESTAMP;
  return {
    _id: review._id,
    userId: review.userId || `reviewer-${index + 1}`,
    productId: review.productId,
    orderId: review.orderId,
    authorName: String(review.authorName || 'FitFusion Shopper').trim(),
    rating: Math.max(1, Math.min(5, Number(review.rating || 5))),
    text: String(review.text || '').trim(),
    isVerified: review.isVerified !== false,
    createdAt,
    updatedAt: review.updatedAt || createdAt,
  };
}

function mergeSeedProducts(existingProducts: LocalProduct[]) {
  const byId = new Map(existingProducts.map((product, index) => [product._id, normalizeProduct(product, index)]));

  SEEDED_STOREFRONT_PRODUCTS.forEach((seed, index) => {
    if (!byId.has(seed._id)) {
      byId.set(seed._id, normalizeProduct({ ...seed, createdAt: SEED_TIMESTAMP, updatedAt: SEED_TIMESTAMP }, index));
    }
  });

  return Array.from(byId.values());
}

function mergeSeedReviews(existingReviews: LocalReview[]) {
  const byId = new Map(existingReviews.map((review, index) => [review._id, normalizeReview(review, index)]));

  defaultReviews().forEach((seed, index) => {
    if (!byId.has(seed._id)) {
      byId.set(seed._id, normalizeReview(seed, index));
    }
  });

  return Array.from(byId.values());
}

function recalculateProductReviewStats(store: LocalStore) {
  store.products = store.products.map((product) => {
    const matchingReviews = store.reviews.filter((review) => review.productId === product._id);
    if (matchingReviews.length === 0) {
      return product;
    }

    const average = matchingReviews.reduce((sum, review) => sum + review.rating, 0) / matchingReviews.length;
    return {
      ...product,
      rating: Math.round(average * 10) / 10,
      reviewCount: matchingReviews.length,
    };
  });
}

async function ensureStoreFile() {
  await mkdir(STORE_DIRECTORY, { recursive: true });

  try {
    await readFile(STORE_FILE, 'utf8');
  } catch {
    const initialStore: LocalStore = {
      membershipPlans: defaultPlans(),
      memberships: [],
      products: defaultProducts(),
      orders: [],
      attendance: [],
      reviews: defaultReviews(),
    };
    await writeFile(STORE_FILE, JSON.stringify(initialStore, null, 2), 'utf8');
  }
}

async function readStore(): Promise<LocalStore> {
  await ensureStoreFile();

  try {
    const raw = await readFile(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LocalStore>;

    const hydratedStore: LocalStore = {
      membershipPlans:
        Array.isArray(parsed.membershipPlans) && parsed.membershipPlans.length > 0
          ? parsed.membershipPlans
          : defaultPlans(),
      memberships: Array.isArray(parsed.memberships) ? parsed.memberships : [],
      products: mergeSeedProducts(
        Array.isArray(parsed.products) && parsed.products.length > 0
          ? parsed.products.map((product, index) =>
              normalizeProduct(product as Partial<LocalProduct> & { _id: string; name: string }, index),
            )
          : defaultProducts(),
      ),
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      attendance: Array.isArray(parsed.attendance) ? parsed.attendance : [],
      reviews: mergeSeedReviews(
        Array.isArray(parsed.reviews)
          ? parsed.reviews.map((review, index) =>
              normalizeReview(review as Partial<LocalReview> & { _id: string; productId: string }, index),
            )
          : defaultReviews(),
      ),
    };
    recalculateProductReviewStats(hydratedStore);
    return hydratedStore;
  } catch {
    const fallback: LocalStore = {
      membershipPlans: defaultPlans(),
      memberships: [],
      products: defaultProducts(),
      orders: [],
      attendance: [],
      reviews: defaultReviews(),
    };
    recalculateProductReviewStats(fallback);
    return fallback;
  }
}

async function writeStore(store: LocalStore) {
  await ensureStoreFile();
  recalculateProductReviewStats(store);
  await writeFile(STORE_FILE, JSON.stringify(store, null, 2), 'utf8');
}

async function withStoreMutation<T>(mutate: (store: LocalStore) => Promise<T> | T): Promise<T> {
  const run = async () => {
    const store = await readStore();
    const result = await mutate(store);
    await writeStore(store);
    return result;
  };

  const nextRun = writeQueue.then(run, run);
  writeQueue = nextRun.then(() => undefined, () => undefined);
  return nextRun;
}

function effectiveMembershipStatus(membership: LocalMembership) {
  if (membership.status === 'active' && new Date(membership.endDate).getTime() < Date.now()) {
    return 'expired' as const;
  }

  return membership.status;
}

function membershipAmount(plan: LocalMembershipPlan, billingCycle: 'monthly' | 'annual') {
  return billingCycle === 'annual' ? plan.priceAnnual : plan.priceMonthly;
}

function calculateEndDate(startDate: Date, billingCycle: 'monthly' | 'annual') {
  const endDate = new Date(startDate);
  if (billingCycle === 'annual') {
    endDate.setFullYear(endDate.getFullYear() + 1);
  } else {
    endDate.setMonth(endDate.getMonth() + 1);
  }
  return endDate;
}

function latestMembership(store: LocalStore, userId: string) {
  return [...store.memberships]
    .filter((membership) => membership.userId === userId)
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))[0] || null;
}

function decorateMembership(store: LocalStore, membership: LocalMembership | null) {
  if (!membership) {
    return null;
  }

  const plan = store.membershipPlans.find((candidate) => candidate._id === membership.planId) || null;
  const endDate = new Date(membership.endDate);

  return {
    ...cloneMembership(membership),
    status: effectiveMembershipStatus(membership),
    plan: plan ? clonePlan(plan) : null,
    planName: plan?.name || 'Unknown plan',
    amountPaid: plan ? membershipAmount(plan, membership.billingCycle) : 0,
    daysRemaining: Math.max(0, Math.ceil((endDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))),
  };
}

function expireCurrentMemberships(store: LocalStore, userId: string) {
  const updatedAt = now();
  store.memberships = store.memberships.map((membership) => {
    if (membership.userId === userId && ['active', 'trial', 'frozen'].includes(membership.status)) {
      return { ...membership, status: 'expired', updatedAt };
    }

    return membership;
  });
}

function enrichOrder(order: LocalOrder, users: Array<{ _id: string; firstName: string; lastName: string; email: string }>) {
  const user = users.find((candidate) => candidate._id === order.userId) || null;
  return {
    ...cloneOrder(order),
    user: user
      ? {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
        }
      : null,
  };
}

function enrichAttendance(
  attendance: LocalAttendance,
  users: Array<{ _id: string; firstName: string; lastName: string; email: string }>,
) {
  const user = users.find((candidate) => candidate._id === attendance.userId) || null;
  return {
    ...cloneAttendance(attendance),
    user: user
      ? {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
        }
      : null,
  };
}

export async function listMembershipPlans(includeInactive = false) {
  const store = await readStore();
  return store.membershipPlans
    .filter((plan) => includeInactive || plan.isActive)
    .sort((left, right) => Number(right.isFeatured) - Number(left.isFeatured))
    .map(clonePlan);
}

export async function createMembershipPlan(input: Partial<LocalMembershipPlan>) {
  return withStoreMutation((store) => {
    const createdAt = now();
    const plan: LocalMembershipPlan = {
      _id: randomUUID(),
      name: String(input.name || 'New plan').trim(),
      priceMonthly: Number(input.priceMonthly || 0),
      priceAnnual: Number(input.priceAnnual || 0),
      features: Array.isArray(input.features) ? input.features.map(String) : [],
      colorAccent: input.colorAccent || DEFAULT_ACCENT,
      trialDays: Number(input.trialDays || 0),
      maxFreezeDays: Number(input.maxFreezeDays || 14),
      isFeatured: Boolean(input.isFeatured),
      isActive: input.isActive !== false,
      createdAt,
      updatedAt: createdAt,
    };

    store.membershipPlans.push(plan);
    return clonePlan(plan);
  });
}

export async function getMembershipForUser(userId: string) {
  const store = await readStore();
  const membership = decorateMembership(store, latestMembership(store, userId));
  return { membership, daysRemaining: membership?.daysRemaining || 0 };
}

export async function purchaseMembership(userId: string, input: {
  planId: string;
  billingCycle?: 'monthly' | 'annual';
  paymentId?: string;
  autoRenew?: boolean;
}) {
  return withStoreMutation((store) => {
    const plan = store.membershipPlans.find((candidate) => candidate._id === input.planId && candidate.isActive);
    if (!plan) {
      throw new Error('PLAN_NOT_FOUND');
    }

    expireCurrentMemberships(store, userId);

    const startDate = new Date();
    const createdAt = now();
    const membership: LocalMembership = {
      _id: randomUUID(),
      userId,
      planId: plan._id,
      status: 'active',
      startDate: startDate.toISOString(),
      endDate: calculateEndDate(startDate, input.billingCycle || 'monthly').toISOString(),
      billingCycle: input.billingCycle || 'monthly',
      autoRenew: input.autoRenew ?? false,
      freezeDaysUsed: 0,
      paymentId: input.paymentId || `membership_${Date.now()}`,
      createdAt,
      updatedAt: createdAt,
    };

    store.memberships.push(membership);
    return { membership: decorateMembership(store, membership), message: 'Membership activated successfully' };
  });
}

export async function applyAdminMembershipAction(
  userId: string,
  input: { action: 'grant' | 'revoke' | 'extend' | 'change_plan'; planId?: string; billingCycle?: 'monthly' | 'annual'; endDate?: string; reason?: string },
) {
  return withStoreMutation((store) => {
    const currentMembership = latestMembership(store, userId);
    const updatedAt = now();

    if (input.action === 'revoke') {
      if (!currentMembership) {
        throw new Error('MEMBERSHIP_NOT_FOUND');
      }

      const revoked: LocalMembership = {
        ...currentMembership,
        status: 'cancelled',
        cancelledAt: updatedAt,
        cancelReason: input.reason || 'Revoked by admin',
        updatedAt,
      };
      store.memberships = store.memberships.map((membership) =>
        membership._id === currentMembership._id ? revoked : membership,
      );
      return decorateMembership(store, revoked);
    }

    if (input.action === 'extend') {
      if (!currentMembership || !input.endDate) {
        throw new Error('MEMBERSHIP_NOT_FOUND');
      }

      const extended: LocalMembership = {
        ...currentMembership,
        status: 'active',
        endDate: new Date(input.endDate).toISOString(),
        updatedAt,
      };
      store.memberships = store.memberships.map((membership) =>
        membership._id === currentMembership._id ? extended : membership,
      );
      return decorateMembership(store, extended);
    }

    const plan = store.membershipPlans.find((candidate) => candidate._id === input.planId && candidate.isActive);
    if (!plan) {
      throw new Error('PLAN_NOT_FOUND');
    }

    expireCurrentMemberships(store, userId);

    const startDate = new Date();
    const createdAt = now();
    const granted: LocalMembership = {
      _id: randomUUID(),
      userId,
      planId: plan._id,
      status: 'active',
      startDate: startDate.toISOString(),
      endDate: input.endDate
        ? new Date(input.endDate).toISOString()
        : calculateEndDate(startDate, input.billingCycle || 'monthly').toISOString(),
      billingCycle: input.billingCycle || 'monthly',
      autoRenew: false,
      freezeDaysUsed: 0,
      paymentId: `admin_grant_${Date.now()}`,
      createdAt,
      updatedAt: createdAt,
    };
    store.memberships.push(granted);
    return decorateMembership(store, granted);
  });
}

export async function listProducts(options: {
  category?: string;
  search?: string;
  page?: number;
  limit?: number;
  includeInactive?: boolean;
} = {}) {
  const store = await readStore();
  const query = options.search?.trim().toLowerCase();
  const page = Math.max(options.page || 1, 1);
  const limit = Math.max(options.limit || 20, 1);

  let products = store.products.filter((product) => options.includeInactive || product.isActive);

  if (options.category) {
    products = products.filter((product) => product.category === options.category);
  }

  if (query) {
    products = products.filter((product) =>
      [product.name, product.description, product.shortDescription, ...product.tags]
        .join(' ')
        .toLowerCase()
        .includes(query),
    );
  }

  products.sort((left, right) => right.createdAt.localeCompare(left.createdAt));
  const total = products.length;
  const start = (page - 1) * limit;

  return {
    products: products.slice(start, start + limit).map(cloneProduct),
    total,
    page,
    totalPages: Math.max(Math.ceil(total / limit), 1),
  };
}

export async function getProductById(productId: string) {
  const store = await readStore();
  const product = store.products.find((candidate) => candidate._id === productId);
  return product ? cloneProduct(product) : null;
}

export async function getProductBySlug(slug: string) {
  const store = await readStore();
  const product = store.products.find((candidate) => candidate.slug === slug);
  return product ? cloneProduct(product) : null;
}

export async function listProductReviews(productId: string, limit = 10) {
  const store = await readStore();
  return store.reviews
    .filter((review) => review.productId === productId)
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
    .slice(0, limit)
    .map(cloneReview);
}

export async function createProduct(input: Partial<LocalProduct>) {
  return withStoreMutation((store) => {
    const createdAt = now();
    const product = normalizeProduct(
      {
        _id: randomUUID(),
        slug: input.slug || buildProductSlug(String(input.name || 'untitled-product')),
        name: String(input.name || 'Untitled product').trim(),
        brand: input.brand,
        description: String(input.description || 'No description provided.').trim(),
        shortDescription: String(input.shortDescription || input.description || '').trim(),
        category: input.category || 'pantry',
        price: Number(input.price || 0),
        compareAtPrice: input.compareAtPrice !== undefined ? Number(input.compareAtPrice) : undefined,
        images: Array.isArray(input.images) ? input.images.map(String) : [],
        variants: Array.isArray(input.variants)
          ? input.variants.map((variant) => ({
              name: String(variant.name || 'Option').trim(),
              options: Array.isArray(variant.options) ? variant.options.map(String) : [],
            }))
          : [],
        stock: Number(input.stock || 0),
        sku: String(input.sku || `SKU-${Date.now()}`).trim(),
        rating: Number(input.rating || 0),
        reviewCount: Number(input.reviewCount || 0),
        isActive: input.isActive !== false,
        tags: Array.isArray(input.tags) ? input.tags.map(String) : [],
        subscriptionAvailable: Boolean(input.subscriptionAvailable),
        unitLabel: input.unitLabel,
        origin: input.origin,
        highlights: Array.isArray(input.highlights) ? input.highlights : [],
        nutritionHighlights: Array.isArray(input.nutritionHighlights) ? input.nutritionHighlights : [],
        createdAt,
        updatedAt: createdAt,
      },
      store.products.length,
    );

    store.products.unshift(product);
    return cloneProduct(product);
  });
}

export async function updateProduct(productId: string, updates: Partial<LocalProduct>) {
  return withStoreMutation((store) => {
    const index = store.products.findIndex((candidate) => candidate._id === productId);
    if (index === -1) {
      return null;
    }

    const existing = store.products[index];
    const nextProduct = normalizeProduct(
      {
        ...existing,
        ...updates,
        slug:
          updates.slug || updates.name
            ? buildProductSlug(String(updates.slug || updates.name || existing.slug))
            : existing.slug,
        images: updates.images ? updates.images.map(String) : existing.images,
        variants: updates.variants
          ? updates.variants.map((variant) => ({
              name: String(variant.name || 'Option').trim(),
              options: Array.isArray(variant.options) ? variant.options.map(String) : [],
            }))
          : existing.variants,
        tags: updates.tags ? updates.tags.map(String) : existing.tags,
        highlights: updates.highlights ? updates.highlights.map(String) : existing.highlights,
        nutritionHighlights: updates.nutritionHighlights
          ? updates.nutritionHighlights.map((item) => ({ label: String(item.label), value: String(item.value) }))
          : existing.nutritionHighlights,
        updatedAt: now(),
      },
      index,
    );

    store.products[index] = nextProduct;
    return cloneProduct(nextProduct);
  });
}

export async function createOrder(input: {
  userId: string;
  items: Array<{ productId: string; quantity: number; variant?: string }>;
  shippingAddress: LocalOrder['shippingAddress'];
  couponCode?: string;
  paymentId?: string;
}) {
  return withStoreMutation((store) => {
    let subtotal = 0;
    const items: LocalOrder['items'] = [];

    for (const item of input.items) {
      const product = store.products.find((candidate) => candidate._id === item.productId && candidate.isActive);
      if (!product || product.stock < item.quantity) {
        throw new Error(product ? 'OUT_OF_STOCK' : 'PRODUCT_NOT_FOUND');
      }

      product.stock -= item.quantity;
      product.updatedAt = now();
      items.push({
        productId: product._id,
        name: product.name,
        price: product.price,
        quantity: item.quantity,
        variant: item.variant,
      });
      subtotal += product.price * item.quantity;
    }

    const createdAt = now();
    const order: LocalOrder = {
      _id: randomUUID(),
      userId: input.userId,
      items,
      subtotal,
      discount: 0,
      total: subtotal,
      status: 'placed',
      paymentStatus: input.paymentId ? 'paid' : 'pending',
      paymentId: input.paymentId,
      shippingAddress: { ...input.shippingAddress },
      couponCode: input.couponCode,
      estimatedDelivery: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      createdAt,
      updatedAt: createdAt,
    };

    store.orders.unshift(order);
    return cloneOrder(order);
  });
}

export async function createReview(input: {
  userId: string;
  productId: string;
  orderId: string;
  rating: number;
  text: string;
}) {
  return withStoreMutation(async (store) => {
    const order = store.orders.find(
      (candidate) =>
        candidate._id === input.orderId &&
        candidate.userId === input.userId &&
        candidate.status === 'delivered' &&
        candidate.items.some((item) => item.productId === input.productId),
    );

    if (!order) {
      throw new Error('REVIEW_NOT_ALLOWED');
    }

    const product = store.products.find((candidate) => candidate._id === input.productId);
    if (!product) {
      throw new Error('PRODUCT_NOT_FOUND');
    }

    const user = await findDevStoreUserById(input.userId);
    const authorName = user ? `${user.firstName} ${user.lastName}`.trim() : 'FitFusion Shopper';
    const createdAt = now();
    const review: LocalReview = {
      _id: randomUUID(),
      userId: input.userId,
      productId: input.productId,
      orderId: input.orderId,
      authorName,
      rating: Math.max(1, Math.min(5, Number(input.rating || 5))),
      text: String(input.text || '').trim(),
      isVerified: true,
      createdAt,
      updatedAt: createdAt,
    };

    store.reviews.unshift(review);
    recalculateProductReviewStats(store);
    return cloneReview(review);
  });
}

export async function listOrders(options: { userId?: string; page?: number; limit?: number } = {}) {
  const store = await readStore();
  const page = Math.max(options.page || 1, 1);
  const limit = Math.max(options.limit || 20, 1);
  let orders = [...store.orders];

  if (options.userId) {
    orders = orders.filter((order) => order.userId === options.userId);
  }

  orders.sort((left, right) => right.createdAt.localeCompare(left.createdAt));
  const total = orders.length;
  const start = (page - 1) * limit;

  return {
    orders: orders.slice(start, start + limit).map(cloneOrder),
    total,
    page,
    totalPages: Math.max(Math.ceil(total / limit), 1),
  };
}

export async function getOrderForUser(orderId: string, userId: string) {
  const store = await readStore();
  const order = store.orders.find((candidate) => candidate._id === orderId && candidate.userId === userId);
  return order ? cloneOrder(order) : null;
}

export async function updateOrderStatus(orderId: string, status: LocalOrder['status']) {
  return withStoreMutation((store) => {
    const index = store.orders.findIndex((candidate) => candidate._id === orderId);
    if (index === -1) {
      return null;
    }

    const existing = store.orders[index];
    const nextOrder: LocalOrder = {
      ...existing,
      status,
      deliveredAt: status === 'delivered' ? now() : existing.deliveredAt,
      updatedAt: now(),
    };
    store.orders[index] = nextOrder;
    return cloneOrder(nextOrder);
  });
}

export async function createAttendanceRecord(input: {
  userId: string;
  method?: LocalAttendance['method'];
  deviceLat?: number;
  deviceLng?: number;
  isFlagged?: boolean;
  flagReason?: string;
  qrToken?: string;
}) {
  return withStoreMutation((store) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const alreadyCheckedIn = store.attendance.some((entry) => {
      if (entry.userId !== input.userId) {
        return false;
      }

      const checkedInTime = new Date(entry.checkedInAt);
      return checkedInTime >= today && checkedInTime < tomorrow;
    });

    if (alreadyCheckedIn) {
      throw new Error('ALREADY_CHECKED_IN');
    }

    const createdAt = now();
    const attendance: LocalAttendance = {
      _id: randomUUID(),
      userId: input.userId,
      checkedInAt: createdAt,
      method: input.method || 'manual',
      deviceLat: input.deviceLat,
      deviceLng: input.deviceLng,
      isFlagged: Boolean(input.isFlagged),
      flagReason: input.flagReason,
      qrToken: input.qrToken,
      createdAt,
      updatedAt: createdAt,
    };

    store.attendance.unshift(attendance);
    return cloneAttendance(attendance);
  });
}

export async function getAttendanceHistory(userId: string, options?: { month?: number; year?: number }) {
  const store = await readStore();
  let history = store.attendance.filter((entry) => entry.userId === userId);

  if (options?.month && options?.year) {
    history = history.filter((entry) => {
      const date = new Date(entry.checkedInAt);
      return date.getMonth() + 1 === options.month && date.getFullYear() === options.year;
    });
  }

  history.sort((left, right) => right.checkedInAt.localeCompare(left.checkedInAt));

  const allEntries = [...store.attendance]
    .filter((entry) => entry.userId === userId)
    .sort((left, right) => right.checkedInAt.localeCompare(left.checkedInAt));

  let streak = 0;
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);

  for (const entry of allEntries) {
    const date = new Date(entry.checkedInAt);
    date.setHours(0, 0, 0, 0);

    if (date.getTime() === cursor.getTime()) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
      continue;
    }

    if (date.getTime() < cursor.getTime()) {
      break;
    }
  }

  return { history: history.map(cloneAttendance), streak, totalThisMonth: history.length };
}

export async function getAdminAttendanceData(users: Array<{ _id: string; firstName: string; lastName: string; email: string }>, limit = 50) {
  const store = await readStore();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const todayAttendance = store.attendance
    .filter((entry) => {
      const checkedInTime = new Date(entry.checkedInAt);
      return checkedInTime >= today && checkedInTime < tomorrow;
    })
    .sort((left, right) => right.checkedInAt.localeCompare(left.checkedInAt))
    .map((entry) => enrichAttendance(entry, users));

  const recentAttendance = [...store.attendance]
    .sort((left, right) => right.checkedInAt.localeCompare(left.checkedInAt))
    .slice(0, limit)
    .map((entry) => enrichAttendance(entry, users));

  return {
    todayCount: todayAttendance.length,
    totalRecords: store.attendance.length,
    todayAttendance,
    recentAttendance,
    flaggedCheckins: recentAttendance.filter((entry) => entry.isFlagged),
  };
}

export async function getAdminDashboardData() {
  const store = await readStore();
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const activeMemberships = store.memberships.filter((membership) => effectiveMembershipStatus(membership) === 'active');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const todayAttendance = store.attendance.filter((entry) => {
    const checkedInTime = new Date(entry.checkedInAt);
    return checkedInTime >= today && checkedInTime < tomorrow;
  }).length;

  const shopRevenue = store.orders
    .filter((order) => order.paymentStatus === 'paid' && new Date(order.createdAt) >= monthStart)
    .reduce((sum, order) => sum + order.total, 0);

  const thirtyDays = new Date();
  thirtyDays.setDate(thirtyDays.getDate() + 30);
  const expiringMemberships = activeMemberships.filter((membership) => {
    const endDate = new Date(membership.endDate);
    return endDate >= new Date() && endDate <= thirtyDays;
  }).length;

  return {
    activeMembers: activeMemberships.length,
    todayAttendance,
    shopRevenue,
    expiringMemberships,
    lowStockProducts: store.products
      .filter((product) => product.isActive && product.stock < 5)
      .map((product) => ({ _id: product._id, name: product.name, stock: product.stock })),
  };
}

export async function getAdminAnalyticsData() {
  const store = await readStore();
  const peakHoursMap = new Map<string, { _id: { hour: number; day: number }; count: number }>();

  for (const attendance of store.attendance) {
    const date = new Date(attendance.checkedInAt);
    const key = `${date.getDay() + 1}-${date.getHours()}`;
    const existing = peakHoursMap.get(key);

    if (existing) {
      existing.count += 1;
    } else {
      peakHoursMap.set(key, { _id: { hour: date.getHours(), day: date.getDay() + 1 }, count: 1 });
    }
  }

  const paidOrders = store.orders.filter((order) => order.paymentStatus === 'paid');
  const revenue = paidOrders.reduce((sum, order) => sum + order.total, 0);

  return {
    workoutPopularity: [] as Array<{ _id: string; count: number }>,
    shopAnalytics: {
      totalRevenue: revenue,
      totalOrders: paidOrders.length,
      avgOrderValue: paidOrders.length > 0 ? revenue / paidOrders.length : 0,
    },
    peakHours: Array.from(peakHoursMap.values()).sort((left, right) => right.count - left.count).slice(0, 10),
  };
}

export async function listAdminOrders(users: Array<{ _id: string; firstName: string; lastName: string; email: string }>, limit = 50) {
  const store = await readStore();
  return [...store.orders]
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
    .slice(0, limit)
    .map((order) => enrichOrder(order, users));
}

export async function getLocalDataSnapshot() {
  const store = await readStore();
  recalculateProductReviewStats(store);

  return {
    membershipPlans: store.membershipPlans.map(clonePlan),
    memberships: store.memberships.map(cloneMembership),
    products: store.products.map(cloneProduct),
    orders: store.orders.map(cloneOrder),
    attendance: store.attendance.map(cloneAttendance),
    reviews: store.reviews.map(cloneReview),
  };
}
