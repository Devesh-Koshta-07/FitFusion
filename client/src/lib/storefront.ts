import { getShopCategoryLabel } from '@shared/storefront';

export interface StorefrontProduct {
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
  nutritionHighlights: Array<{ label: string; value: string }>;
  createdAt?: string;
  updatedAt?: string;
}

export interface StorefrontReview {
  _id: string;
  rating: number;
  text: string;
  isVerified: boolean;
  createdAt: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
  };
}

export interface StoreRecommendation {
  product: StorefrontProduct;
  reason: string;
  badge: string;
}

export interface MembershipPlan {
  _id: string;
  name: string;
  priceMonthly: number;
  priceAnnual: number;
  features: string[];
  colorAccent?: string;
  isFeatured?: boolean;
}

export interface Membership {
  _id: string;
  status: string;
  billingCycle: 'monthly' | 'annual';
  endDate: string;
  planName: string | null;
  daysRemaining: number;
  amountPaid: number;
  plan?: MembershipPlan | null;
}

export interface Order {
  _id: string;
  subtotal?: number;
  discount?: number;
  total: number;
  status: string;
  paymentStatus: string;
  createdAt: string;
  estimatedDelivery?: string;
  shippingAddress?: CheckoutAddress;
  items: Array<{ productId?: string; name: string; quantity: number; price?: number }>;
}

export interface AttendanceEntry {
  _id: string;
  checkedInAt: string;
  method: string;
}

export interface CheckoutAddress {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  lat?: number;
  lng?: number;
}

export const SHOP_COLLECTIONS = [
  {
    category: 'fresh-produce',
    title: 'Fresh Produce',
    description: 'Seasonal fruit, greens, and kitchen-ready veg for a better weekly basket.',
    accent: 'from-emerald-400/30 via-lime-300/10 to-transparent',
  },
  {
    category: 'dairy-eggs',
    title: 'Breakfast Essentials',
    description: 'Eggs, Greek yogurt, and protein-friendly basics you will actually repeat.',
    accent: 'from-amber-300/30 via-orange-200/10 to-transparent',
  },
  {
    category: 'pantry',
    title: 'Pantry Upgrades',
    description: 'Smarter staples for oats, dressings, smoothies, and prep-heavy weeks.',
    accent: 'from-sky-400/30 via-cyan-300/10 to-transparent',
  },
] as const;

export function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value || 0);
}

export function formatDate(value: string) {
  return new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function buildProductHref(product: Pick<StorefrontProduct, 'slug'>) {
  return `/store/product/${product.slug}`;
}

export function getCollectionLabel(category: string) {
  return getShopCategoryLabel(category);
}

export function getProductPrimaryImage(product: Pick<StorefrontProduct, 'images' | 'name'>) {
  return product.images[0] || `https://placehold.co/1200x900/0f172a/f8fafc?text=${encodeURIComponent(product.name)}`;
}

export function calculateDiscountPercent(product: Pick<StorefrontProduct, 'price' | 'compareAtPrice'>) {
  if (!product.compareAtPrice || product.compareAtPrice <= product.price) {
    return 0;
  }

  return Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100);
}
