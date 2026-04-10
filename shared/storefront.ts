export const SHOP_CATEGORY_OPTIONS = [
  { value: 'fresh-produce', label: 'Fresh Produce' },
  { value: 'dairy-eggs', label: 'Dairy & Eggs' },
  { value: 'bakery', label: 'Bakery' },
  { value: 'pantry', label: 'Pantry Staples' },
  { value: 'beverages', label: 'Beverages' },
  { value: 'snacks', label: 'Healthy Snacks' },
  { value: 'supplements', label: 'Supplements' },
  { value: 'apparel', label: 'Apparel' },
  { value: 'equipment', label: 'Equipment' },
  { value: 'accessories', label: 'Accessories' },
] as const;

export interface StorefrontNutritionHighlight {
  label: string;
  value: string;
}

export interface StorefrontSeedProduct {
  _id: string;
  slug: string;
  name: string;
  brand: string;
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
  unitLabel: string;
  origin: string;
  highlights: string[];
  nutritionHighlights: StorefrontNutritionHighlight[];
}

export interface StorefrontSeedReview {
  _id: string;
  productId: string;
  authorName: string;
  rating: number;
  text: string;
  isVerified: boolean;
  createdAt: string;
}

export function buildProductSlug(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const REVIEW_TIMESTAMP = '2026-02-14T08:00:00.000Z';

export const SEEDED_STOREFRONT_PRODUCTS: StorefrontSeedProduct[] = [
  {
    _id: 'prod-avocado-pack',
    slug: 'hass-avocado-pack',
    name: 'Hass Avocado Pack',
    brand: 'FitFusion Fresh',
    description:
      'Creamy, ready-to-ripen Hass avocados selected for breakfast bowls, sourdough toast, and post-workout healthy fats.',
    shortDescription: 'Premium ripe-ready avocados for toast, bowls, and salads.',
    category: 'fresh-produce',
    price: 329,
    compareAtPrice: 379,
    images: [
      'https://loremflickr.com/1200/900/avocado,produce?lock=101',
      'https://loremflickr.com/1200/900/avocado,fruit?lock=102',
      'https://loremflickr.com/1200/900/avocado,kitchen?lock=103',
    ],
    variants: [{ name: 'Pack size', options: ['4 pieces'] }],
    stock: 26,
    sku: 'FF-GROC-AVO-001',
    rating: 4.8,
    reviewCount: 42,
    isActive: true,
    tags: ['healthy-fats', 'breakfast', 'toast', 'salads', 'fresh'],
    subscriptionAvailable: false,
    unitLabel: 'Pack of 4',
    origin: 'Ooty, Tamil Nadu',
    highlights: ['Hand-graded size consistency', 'Ready to ripen at room temperature', 'Works for smoothies and salads'],
    nutritionHighlights: [
      { label: 'Fiber', value: '7g / fruit' },
      { label: 'Potassium', value: '485mg' },
      { label: 'Healthy fats', value: '15g' },
    ],
  },
  {
    _id: 'prod-blueberry-punnet',
    slug: 'blueberry-punnet',
    name: 'Blueberry Punnet',
    brand: 'FitFusion Fresh',
    description:
      'Sweet-tart blueberries with a clean finish, ideal for overnight oats, yogurt bowls, and smoothie prep.',
    shortDescription: 'Juicy antioxidant-rich blueberries packed for breakfast and snacks.',
    category: 'fresh-produce',
    price: 249,
    compareAtPrice: 289,
    images: [
      'https://loremflickr.com/1200/900/blueberries,fruit?lock=111',
      'https://loremflickr.com/1200/900/blueberries,breakfast?lock=112',
      'https://loremflickr.com/1200/900/berries,produce?lock=113',
    ],
    variants: [{ name: 'Size', options: ['125g punnet'] }],
    stock: 33,
    sku: 'FF-GROC-BLU-002',
    rating: 4.7,
    reviewCount: 35,
    isActive: true,
    tags: ['berries', 'breakfast', 'smoothie', 'antioxidants', 'snack'],
    subscriptionAvailable: false,
    unitLabel: '125g punnet',
    origin: 'Himachal Pradesh',
    highlights: ['No added sugar', 'Snacking-ready wash and eat fruit', 'Pairs with yogurt and oats'],
    nutritionHighlights: [
      { label: 'Vitamin C', value: '16% DV' },
      { label: 'Antioxidants', value: 'High' },
      { label: 'Calories', value: '71 / cup' },
    ],
  },
  {
    _id: 'prod-greek-yogurt',
    slug: 'plain-greek-yogurt',
    name: 'Plain Greek Yogurt',
    brand: 'FitFusion Kitchen',
    description:
      'Thick strained yogurt with a clean tang and high protein profile for parfaits, dips, or a quick recovery bowl.',
    shortDescription: 'High-protein Greek yogurt with a rich texture and clean finish.',
    category: 'dairy-eggs',
    price: 165,
    compareAtPrice: 195,
    images: [
      'https://loremflickr.com/1200/900/greek-yogurt,dairy?lock=121',
      'https://loremflickr.com/1200/900/yogurt,breakfast?lock=122',
      'https://loremflickr.com/1200/900/yogurt,berries?lock=123',
    ],
    variants: [{ name: 'Tub size', options: ['400g'] }],
    stock: 18,
    sku: 'FF-GROC-GRK-003',
    rating: 4.9,
    reviewCount: 58,
    isActive: true,
    tags: ['protein', 'breakfast', 'recovery', 'probiotic', 'snack'],
    subscriptionAvailable: true,
    unitLabel: '400g tub',
    origin: 'Bengaluru, Karnataka',
    highlights: ['Made fresh in small batches', 'High satiety snack', 'Great with berries or granola'],
    nutritionHighlights: [
      { label: 'Protein', value: '10g / 100g' },
      { label: 'Calcium', value: '120mg' },
      { label: 'Live cultures', value: 'Yes' },
    ],
  },
  {
    _id: 'prod-free-range-eggs',
    slug: 'free-range-eggs',
    name: 'Free Range Eggs',
    brand: 'FitFusion Farm',
    description:
      'Fresh dozen eggs sourced from free-range farms, ideal for high-protein breakfasts, baking, and meal prep.',
    shortDescription: 'Farm-fresh eggs for omelettes, baking, and high-protein prep.',
    category: 'dairy-eggs',
    price: 189,
    compareAtPrice: 219,
    images: [
      'https://loremflickr.com/1200/900/eggs,farm?lock=131',
      'https://loremflickr.com/1200/900/eggs,breakfast?lock=132',
      'https://loremflickr.com/1200/900/omelette,eggs?lock=133',
    ],
    variants: [{ name: 'Tray', options: ['12 eggs'] }],
    stock: 44,
    sku: 'FF-GROC-EGG-004',
    rating: 4.7,
    reviewCount: 64,
    isActive: true,
    tags: ['protein', 'breakfast', 'meal-prep', 'baking', 'farm'],
    subscriptionAvailable: true,
    unitLabel: 'Tray of 12',
    origin: 'Coimbatore, Tamil Nadu',
    highlights: ['Collected every morning', 'Strong shells and bright yolks', 'Reliable source for daily protein'],
    nutritionHighlights: [
      { label: 'Protein', value: '6g / egg' },
      { label: 'Vitamin B12', value: '0.5mcg' },
      { label: 'Calories', value: '72 / egg' },
    ],
  },
  {
    _id: 'prod-baby-spinach',
    slug: 'baby-spinach-leaves',
    name: 'Baby Spinach Leaves',
    brand: 'FitFusion Fresh',
    description:
      'Tender spinach leaves packed for salads, wraps, green smoothies, and quick sauteed sides.',
    shortDescription: 'Tender pre-trimmed spinach leaves for salads, wraps, and smoothies.',
    category: 'fresh-produce',
    price: 99,
    compareAtPrice: 119,
    images: [
      'https://loremflickr.com/1200/900/spinach,greens?lock=141',
      'https://loremflickr.com/1200/900/spinach,salad?lock=142',
      'https://loremflickr.com/1200/900/greens,produce?lock=143',
    ],
    variants: [{ name: 'Bag size', options: ['200g'] }],
    stock: 28,
    sku: 'FF-GROC-SPN-005',
    rating: 4.6,
    reviewCount: 27,
    isActive: true,
    tags: ['greens', 'salad', 'smoothie', 'iron', 'fresh'],
    subscriptionAvailable: false,
    unitLabel: '200g bag',
    origin: 'Pune, Maharashtra',
    highlights: ['Triple washed', 'Smoothie-ready leaves', 'Easy weekday salad base'],
    nutritionHighlights: [
      { label: 'Iron', value: '2.7mg / 100g' },
      { label: 'Vitamin K', value: '483mcg' },
      { label: 'Calories', value: '23 / 100g' },
    ],
  },
  {
    _id: 'prod-rolled-oats',
    slug: 'stone-ground-rolled-oats',
    name: 'Stone Ground Rolled Oats',
    brand: 'FitFusion Pantry',
    description:
      'Wholegrain rolled oats with a hearty texture, made for overnight oats, porridge, energy bars, and pancake batter.',
    shortDescription: 'Slow-digesting rolled oats for breakfast bowls and baking.',
    category: 'pantry',
    price: 225,
    compareAtPrice: 259,
    images: [
      'https://loremflickr.com/1200/900/oats,breakfast?lock=151',
      'https://loremflickr.com/1200/900/oatmeal,bowl?lock=152',
      'https://loremflickr.com/1200/900/oats,pantry?lock=153',
    ],
    variants: [{ name: 'Pack size', options: ['900g'] }],
    stock: 39,
    sku: 'FF-GROC-OAT-006',
    rating: 4.8,
    reviewCount: 46,
    isActive: true,
    tags: ['breakfast', 'wholegrain', 'fiber', 'overnight-oats', 'meal-prep'],
    subscriptionAvailable: true,
    unitLabel: '900g pack',
    origin: 'Punjab',
    highlights: ['Stone ground for hearty texture', 'No artificial flavoring', 'Great for overnight oats jars'],
    nutritionHighlights: [
      { label: 'Fiber', value: '10g / 100g' },
      { label: 'Protein', value: '13g / 100g' },
      { label: 'Wholegrain', value: '100%' },
    ],
  },
  {
    _id: 'prod-almond-milk',
    slug: 'unsweetened-almond-milk',
    name: 'Unsweetened Almond Milk',
    brand: 'FitFusion Pantry',
    description:
      'Smooth dairy-free almond milk with a neutral finish for cereal, shakes, coffee, and post-workout smoothies.',
    shortDescription: 'Unsweetened almond milk for shakes, cereal, and coffee.',
    category: 'beverages',
    price: 299,
    compareAtPrice: 339,
    images: [
      'https://loremflickr.com/1200/900/almond-milk,drink?lock=161',
      'https://loremflickr.com/1200/900/milk,almonds?lock=162',
      'https://loremflickr.com/1200/900/plant-milk,coffee?lock=163',
    ],
    variants: [{ name: 'Carton', options: ['1 litre'] }],
    stock: 24,
    sku: 'FF-GROC-ALM-007',
    rating: 4.5,
    reviewCount: 21,
    isActive: true,
    tags: ['dairy-free', 'smoothie', 'breakfast', 'vegan', 'coffee'],
    subscriptionAvailable: true,
    unitLabel: '1 litre carton',
    origin: 'Goa',
    highlights: ['No added sugar', 'Smooth blend for coffee and oats', 'Vegan-friendly pantry staple'],
    nutritionHighlights: [
      { label: 'Calories', value: '39 / cup' },
      { label: 'Sugar', value: '0g' },
      { label: 'Calcium', value: 'Fortified' },
    ],
  },
  {
    _id: 'prod-sourdough-loaf',
    slug: 'multigrain-sourdough-loaf',
    name: 'Multigrain Sourdough Loaf',
    brand: 'FitFusion Bakery',
    description:
      'Naturally fermented multigrain sourdough with a crisp crust and chewy crumb, built for avo toast and sandwiches.',
    shortDescription: 'Fermented multigrain sourdough perfect for toast and sandwiches.',
    category: 'bakery',
    price: 179,
    compareAtPrice: 209,
    images: [
      'https://loremflickr.com/1200/900/sourdough,bread?lock=171',
      'https://loremflickr.com/1200/900/bread,toast?lock=172',
      'https://loremflickr.com/1200/900/bakery,loaf?lock=173',
    ],
    variants: [{ name: 'Loaf', options: ['400g'] }],
    stock: 19,
    sku: 'FF-GROC-BRD-008',
    rating: 4.7,
    reviewCount: 29,
    isActive: true,
    tags: ['toast', 'breakfast', 'sandwich', 'bakery', 'fermented'],
    subscriptionAvailable: false,
    unitLabel: '400g loaf',
    origin: 'Mumbai, Maharashtra',
    highlights: ['Naturally fermented dough', 'Balanced chew and crust', 'Excellent for avocado toast'],
    nutritionHighlights: [
      { label: 'Protein', value: '8g / 2 slices' },
      { label: 'Fiber', value: '4g / 2 slices' },
      { label: 'Whole grains', value: '4' },
    ],
  },
  {
    _id: 'prod-cherry-tomatoes',
    slug: 'cherry-tomatoes-box',
    name: 'Cherry Tomatoes Box',
    brand: 'FitFusion Fresh',
    description:
      'Sweet and bright cherry tomatoes selected for salads, omelettes, grazing boards, and oven roasting.',
    shortDescription: 'Sweet cherry tomatoes for salads, omelettes, and roasting.',
    category: 'fresh-produce',
    price: 119,
    compareAtPrice: 139,
    images: [
      'https://loremflickr.com/1200/900/cherry-tomatoes,produce?lock=181',
      'https://loremflickr.com/1200/900/tomatoes,salad?lock=182',
      'https://loremflickr.com/1200/900/tomatoes,kitchen?lock=183',
    ],
    variants: [{ name: 'Box', options: ['250g'] }],
    stock: 31,
    sku: 'FF-GROC-TOM-009',
    rating: 4.6,
    reviewCount: 18,
    isActive: true,
    tags: ['salads', 'omelette', 'fresh', 'produce', 'roasting'],
    subscriptionAvailable: false,
    unitLabel: '250g box',
    origin: 'Nashik, Maharashtra',
    highlights: ['Bursting sweet finish', 'Snackable and salad-friendly', 'Pairs with eggs and spinach'],
    nutritionHighlights: [
      { label: 'Vitamin C', value: '14mg / 100g' },
      { label: 'Lycopene', value: 'High' },
      { label: 'Calories', value: '18 / 100g' },
    ],
  },
  {
    _id: 'prod-olive-oil',
    slug: 'extra-virgin-olive-oil',
    name: 'Extra Virgin Olive Oil',
    brand: 'FitFusion Pantry',
    description:
      'Cold extracted extra virgin olive oil with a peppery finish for dressing greens, pan searing eggs, or finishing toast.',
    shortDescription: 'Cold extracted extra virgin olive oil for salads and home cooking.',
    category: 'pantry',
    price: 549,
    compareAtPrice: 599,
    images: [
      'https://loremflickr.com/1200/900/olive-oil,bottle?lock=191',
      'https://loremflickr.com/1200/900/olive-oil,salad?lock=192',
      'https://loremflickr.com/1200/900/oil,kitchen?lock=193',
    ],
    variants: [{ name: 'Bottle', options: ['500ml'] }],
    stock: 16,
    sku: 'FF-GROC-OIL-010',
    rating: 4.8,
    reviewCount: 23,
    isActive: true,
    tags: ['cooking', 'dressings', 'healthy-fats', 'salads', 'pantry'],
    subscriptionAvailable: true,
    unitLabel: '500ml bottle',
    origin: 'Imported and bottled in India',
    highlights: ['Cold extracted', 'Peppery finish', 'Ideal pantry upgrade for everyday cooking'],
    nutritionHighlights: [
      { label: 'Healthy fats', value: '14g / tbsp' },
      { label: 'Trans fat', value: '0g' },
      { label: 'Use', value: 'Dressings and light saute' },
    ],
  },
];

export const SEEDED_STOREFRONT_REVIEWS: StorefrontSeedReview[] = [
  {
    _id: 'review-avocado-1',
    productId: 'prod-avocado-pack',
    authorName: 'Neha Kapoor',
    rating: 5,
    text: 'Perfect for sourdough toast. Two were ready the same day and the rest ripened evenly over the week.',
    isVerified: true,
    createdAt: REVIEW_TIMESTAMP,
  },
  {
    _id: 'review-blueberry-1',
    productId: 'prod-blueberry-punnet',
    authorName: 'Raghav Mehta',
    rating: 4,
    text: 'Clean berries with almost no mushy pieces. Worked really well in overnight oats.',
    isVerified: true,
    createdAt: REVIEW_TIMESTAMP,
  },
  {
    _id: 'review-yogurt-1',
    productId: 'prod-greek-yogurt',
    authorName: 'Aanya Sharma',
    rating: 5,
    text: 'The texture is thick enough for parfaits and the protein count makes it worth repeating every week.',
    isVerified: true,
    createdAt: REVIEW_TIMESTAMP,
  },
  {
    _id: 'review-eggs-1',
    productId: 'prod-free-range-eggs',
    authorName: 'Kabir Anand',
    rating: 5,
    text: 'Bright yolks and no cracked shells on delivery. This has become my default breakfast stock-up.',
    isVerified: true,
    createdAt: REVIEW_TIMESTAMP,
  },
  {
    _id: 'review-spinach-1',
    productId: 'prod-baby-spinach',
    authorName: 'Ira Sen',
    rating: 4,
    text: 'Fresh and tender. I used the whole bag across salads and a smoothie without much trimming.',
    isVerified: true,
    createdAt: REVIEW_TIMESTAMP,
  },
  {
    _id: 'review-oats-1',
    productId: 'prod-rolled-oats',
    authorName: 'Mohit Jain',
    rating: 5,
    text: 'Great texture after soaking overnight and not dusty like the supermarket packs I was buying before.',
    isVerified: true,
    createdAt: REVIEW_TIMESTAMP,
  },
  {
    _id: 'review-bread-1',
    productId: 'prod-sourdough-loaf',
    authorName: 'Sara Thomas',
    rating: 5,
    text: 'Actually tastes like a bakery loaf and crisps up beautifully without turning dry.',
    isVerified: true,
    createdAt: REVIEW_TIMESTAMP,
  },
  {
    _id: 'review-oil-1',
    productId: 'prod-olive-oil',
    authorName: 'Arjun Bose',
    rating: 4,
    text: 'Good peppery finish for salads. The bottle feels premium and pours cleanly.',
    isVerified: true,
    createdAt: REVIEW_TIMESTAMP,
  },
];

const CATEGORY_LABELS: Map<string, string> = new Map(
  SHOP_CATEGORY_OPTIONS.map((option) => [option.value, option.label] as [string, string]),
);

export function getShopCategoryLabel(category: string) {
  return CATEGORY_LABELS.get(category) || 'Store';
}
