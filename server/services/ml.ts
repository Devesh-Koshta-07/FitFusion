type DateLike = Date | string | undefined | null;

export interface ProductSearchDocument {
  _id: string;
  name: string;
  category: string;
  price: number;
  shortDescription?: string;
  description?: string;
  tags?: string[];
  brand?: string;
  unitLabel?: string;
  highlights?: string[];
  nutritionHighlights?: Array<{ label?: string; value?: string }>;
  rating?: number;
  reviewCount?: number;
  stock?: number;
}

export interface OrderSignal {
  createdAt?: DateLike;
  paymentStatus?: string;
  status?: string;
  items: Array<{
    productId?: string | { toString(): string } | null;
    quantity?: number;
  }>;
}

export interface SearchRankedResult<T> {
  product: T;
  score: number;
  matchedTerms: string[];
  reason: string;
}

export interface RecommendationResult<T> {
  product: T;
  score: number;
  reason: string;
  badge: string;
}

export interface ChurnMemberInput {
  memberId: string;
  firstName: string;
  lastName: string;
  email: string;
  createdAt?: DateLike;
  onboardingCompleted?: boolean;
  activityLevel?: string;
  trainingDaysPerWeek?: number;
  fitnessGoal?: string;
  membership?: {
    status?: string;
    startDate?: DateLike;
    endDate?: DateLike;
    billingCycle?: string;
    autoRenew?: boolean;
    freezeDaysUsed?: number;
    maxFreezeDays?: number;
    planName?: string | null;
  } | null;
  attendance?: Array<{
    checkedInAt?: DateLike;
    isFlagged?: boolean;
  }>;
  orders?: Array<{
    total?: number;
    paymentStatus?: string;
    status?: string;
    createdAt?: DateLike;
  }>;
  workouts?: Array<{
    startedAt?: DateLike;
  }>;
}

export interface ChurnPrediction {
  riskScore: number;
  riskLabel: 'low' | 'medium' | 'high';
  confidence: number;
  recommendedAction: string;
  primaryDrivers: string[];
  snapshot: {
    membershipStatus: string;
    daysUntilRenewal: number | null;
    daysSinceLastCheckIn: number | null;
    checkInsLast30: number;
    paidOrdersLast90: number;
    lifetimeValue: number;
    profileStrength: number;
  };
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const BM25_K1 = 1.4;
const BM25_B = 0.75;

const STOP_WORDS = new Set([
  'a',
  'an',
  'and',
  'are',
  'as',
  'at',
  'be',
  'but',
  'by',
  'for',
  'from',
  'in',
  'into',
  'is',
  'it',
  'its',
  'made',
  'more',
  'of',
  'on',
  'or',
  'our',
  'out',
  'pack',
  'per',
  'ready',
  'that',
  'the',
  'their',
  'this',
  'to',
  'use',
  'with',
  'your',
]);

const QUERY_SYNONYMS: Record<string, string[]> = {
  avocado: ['avocados', 'healthy-fats', 'toast'],
  berry: ['berries', 'blueberry', 'antioxidants'],
  bread: ['toast', 'sourdough', 'bakery'],
  breakfast: ['toast', 'oats', 'eggs', 'yogurt', 'smoothie'],
  dairy: ['yogurt', 'milk'],
  egg: ['eggs', 'protein', 'breakfast'],
  fat: ['healthy-fats', 'avocado', 'olive'],
  fiber: ['wholegrain', 'greens', 'oats'],
  green: ['greens', 'spinach', 'salad'],
  milk: ['almond', 'dairy-free', 'coffee'],
  oat: ['oats', 'overnight-oats', 'wholegrain'],
  oil: ['olive', 'dressings', 'healthy-fats'],
  protein: ['eggs', 'yogurt', 'recovery', 'meal-prep'],
  salad: ['greens', 'spinach', 'tomatoes', 'dressings'],
  shake: ['smoothie', 'milk', 'berries'],
  smoothie: ['berries', 'almond', 'spinach', 'breakfast'],
  toast: ['sourdough', 'bread', 'avocado'],
  yogurt: ['greek', 'protein', 'probiotic'],
};

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function safeString(value: unknown) {
  return typeof value === 'string' ? value : '';
}

function toTimestamp(value: DateLike) {
  if (!value) {
    return null;
  }

  const parsed = value instanceof Date ? value : new Date(value);
  const timestamp = parsed.getTime();
  return Number.isFinite(timestamp) ? timestamp : null;
}

function daysSince(value: DateLike, now = Date.now()) {
  const timestamp = toTimestamp(value);
  if (!timestamp) {
    return null;
  }

  return Math.max(0, Math.floor((now - timestamp) / MS_PER_DAY));
}

function daysUntil(value: DateLike, now = Date.now()) {
  const timestamp = toTimestamp(value);
  if (!timestamp) {
    return null;
  }

  return Math.ceil((timestamp - now) / MS_PER_DAY);
}

function normalizeToken(value: string) {
  let token = value.toLowerCase().replace(/[^a-z0-9]+/g, '');

  if (token.endsWith('ies') && token.length > 4) {
    token = `${token.slice(0, -3)}y`;
  } else if (token.endsWith('es') && token.length > 4) {
    token = token.slice(0, -2);
  } else if (token.endsWith('s') && token.length > 3 && !token.endsWith('ss')) {
    token = token.slice(0, -1);
  }

  return token;
}

function normalizeText(value: string) {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]+/g, ' ')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(value: string) {
  return normalizeText(value)
    .split(' ')
    .map(normalizeToken)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

function buildExpandedQueryWeights(query: string) {
  const weights = new Map<string, number>();
  const baseTokens = tokenize(query);

  for (const token of baseTokens) {
    weights.set(token, Math.max(weights.get(token) || 0, 1));

    const synonyms = QUERY_SYNONYMS[token] || [];
    for (const synonym of synonyms) {
      const normalized = normalizeToken(synonym);
      if (!normalized) {
        continue;
      }

      weights.set(normalized, Math.max(weights.get(normalized) || 0, 0.45));
    }
  }

  return weights;
}

function toTrigrams(value: string) {
  const normalized = `  ${normalizeText(value)}  `;
  const trigrams = new Set<string>();

  if (normalized.trim().length < 3) {
    if (normalized.trim()) {
      trigrams.add(normalized.trim());
    }
    return trigrams;
  }

  for (let index = 0; index < normalized.length - 2; index += 1) {
    trigrams.add(normalized.slice(index, index + 3));
  }

  return trigrams;
}

function trigramSimilarity(left: Set<string>, right: Set<string>) {
  if (left.size === 0 || right.size === 0) {
    return 0;
  }

  let matches = 0;
  for (const gram of Array.from(left)) {
    if (right.has(gram)) {
      matches += 1;
    }
  }

  return matches / (left.size + right.size - matches);
}

function addWeightedTokens(target: Map<string, number>, source: string | string[] | undefined, weight: number) {
  const values = Array.isArray(source) ? source : [source || ''];

  for (const value of values) {
    for (const token of tokenize(value)) {
      target.set(token, (target.get(token) || 0) + weight);
    }
  }
}

interface PreparedProduct<T extends ProductSearchDocument> {
  product: T;
  tokenWeights: Map<string, number>;
  vectorWeights: Map<string, number>;
  magnitude: number;
  docLength: number;
  normalizedName: string;
  normalizedText: string;
  nameTrigrams: Set<string>;
  textTrigrams: Set<string>;
  tagSet: Set<string>;
  popularity: number;
}

interface PreparedCorpus<T extends ProductSearchDocument> {
  documents: PreparedProduct<T>[];
  byId: Map<string, PreparedProduct<T>>;
  idfByToken: Map<string, number>;
  averageDocLength: number;
}

function buildPreparedCorpus<T extends ProductSearchDocument>(products: T[]): PreparedCorpus<T> {
  const initialDocuments = products.map((product) => {
    const tokenWeights = new Map<string, number>();
    const nutritionText = Array.isArray(product.nutritionHighlights)
      ? product.nutritionHighlights.flatMap((entry) => [safeString(entry.label), safeString(entry.value)])
      : [];

    addWeightedTokens(tokenWeights, product.name, 3.4);
    addWeightedTokens(tokenWeights, product.brand, 1.1);
    addWeightedTokens(tokenWeights, product.category, 1.6);
    addWeightedTokens(tokenWeights, product.shortDescription, 2.3);
    addWeightedTokens(tokenWeights, product.description, 1.4);
    addWeightedTokens(tokenWeights, product.tags, 2.6);
    addWeightedTokens(tokenWeights, product.highlights, 1.6);
    addWeightedTokens(tokenWeights, nutritionText, 1.15);
    addWeightedTokens(tokenWeights, product.unitLabel, 0.7);

    const docLength = Array.from(tokenWeights.values()).reduce((sum, value) => sum + value, 0) || 1;
    const normalizedName = normalizeText(product.name);
    const normalizedText = normalizeText(
      [
        product.name,
        product.shortDescription,
        product.description,
        product.category,
        ...(product.tags || []),
        ...(product.highlights || []),
        ...nutritionText,
      ]
        .filter(Boolean)
        .join(' '),
    );

    const reviewCount = Number(product.reviewCount || 0);
    const rating = clamp(Number(product.rating || 0) / 5, 0, 1);
    const popularity = rating * 0.62 + (1 - Math.exp(-reviewCount / 12)) * 0.38;

    return {
      product,
      tokenWeights,
      vectorWeights: new Map<string, number>(),
      magnitude: 0,
      docLength,
      normalizedName,
      normalizedText,
      nameTrigrams: toTrigrams(product.name),
      textTrigrams: toTrigrams(normalizedText),
      tagSet: new Set((product.tags || []).map(normalizeToken).filter(Boolean)),
      popularity,
    };
  });

  const dfByToken = new Map<string, number>();
  for (const document of initialDocuments) {
    for (const token of Array.from(document.tokenWeights.keys())) {
      dfByToken.set(token, (dfByToken.get(token) || 0) + 1);
    }
  }

  const documentCount = Math.max(initialDocuments.length, 1);
  const averageDocLength =
    initialDocuments.reduce((sum, document) => sum + document.docLength, 0) / documentCount || 1;
  const idfByToken = new Map<string, number>();

  for (const [token, documentFrequency] of Array.from(dfByToken.entries())) {
    idfByToken.set(token, Math.log(1 + (documentCount - documentFrequency + 0.5) / (documentFrequency + 0.5)));
  }

  const documents = initialDocuments.map((document) => {
    const vectorWeights = new Map<string, number>();
    let magnitude = 0;

    for (const [token, tf] of Array.from(document.tokenWeights.entries())) {
      const weight = (tf / document.docLength) * (idfByToken.get(token) || 1);
      vectorWeights.set(token, weight);
      magnitude += weight * weight;
    }

    return {
      ...document,
      vectorWeights,
      magnitude: Math.sqrt(magnitude),
    };
  });

  return {
    documents,
    byId: new Map(documents.map((document) => [document.product._id, document])),
    idfByToken,
    averageDocLength,
  };
}

function bm25Score(tf: number, docLength: number, averageDocLength: number, idf: number) {
  const numerator = tf * (BM25_K1 + 1);
  const denominator = tf + BM25_K1 * (1 - BM25_B + BM25_B * (docLength / averageDocLength));
  return idf * (numerator / denominator);
}

function cosineSimilarity<T extends ProductSearchDocument>(
  left: PreparedProduct<T>,
  right: PreparedProduct<T>,
) {
  if (!left.magnitude || !right.magnitude) {
    return 0;
  }

  let dotProduct = 0;
  const [smaller, larger] =
    left.vectorWeights.size < right.vectorWeights.size
      ? [left.vectorWeights, right.vectorWeights]
      : [right.vectorWeights, left.vectorWeights];

  for (const [token, weight] of Array.from(smaller.entries())) {
    dotProduct += weight * (larger.get(token) || 0);
  }

  return dotProduct / (left.magnitude * right.magnitude);
}

function normalizeProductId(value: string | { toString(): string } | null | undefined) {
  if (!value) {
    return '';
  }

  if (typeof value === 'string') {
    return value;
  }

  return value.toString();
}

function shouldUseOrderForSignals(order: OrderSignal) {
  if (order.paymentStatus) {
    return ['paid', 'refunded'].includes(order.paymentStatus) || order.paymentStatus === 'pending';
  }

  if (order.status) {
    return ['placed', 'packed', 'shipped', 'delivered'].includes(order.status);
  }

  return true;
}

function buildCoPurchaseSignals(orders: OrderSignal[]) {
  const itemCounts = new Map<string, number>();
  const pairCounts = new Map<string, number>();

  for (const order of orders) {
    if (!shouldUseOrderForSignals(order)) {
      continue;
    }

    const uniqueIds = Array.from(
      new Set(
        order.items
          .map((item) => normalizeProductId(item.productId))
          .filter(Boolean),
      ),
    );

    for (const productId of uniqueIds) {
      itemCounts.set(productId, (itemCounts.get(productId) || 0) + 1);
    }

    for (let leftIndex = 0; leftIndex < uniqueIds.length; leftIndex += 1) {
      for (let rightIndex = leftIndex + 1; rightIndex < uniqueIds.length; rightIndex += 1) {
        const key = [uniqueIds[leftIndex], uniqueIds[rightIndex]].sort().join('::');
        pairCounts.set(key, (pairCounts.get(key) || 0) + 1);
      }
    }
  }

  return { itemCounts, pairCounts };
}

function coPurchaseScore(
  leftProductId: string,
  rightProductId: string,
  signals: ReturnType<typeof buildCoPurchaseSignals>,
) {
  const key = [leftProductId, rightProductId].sort().join('::');
  const pairCount = signals.pairCounts.get(key) || 0;
  const leftCount = signals.itemCounts.get(leftProductId) || 0;
  const rightCount = signals.itemCounts.get(rightProductId) || 0;

  if (!pairCount || !leftCount || !rightCount) {
    return 0;
  }

  return pairCount / Math.sqrt(leftCount * rightCount);
}

function describeSearchReason<T extends ProductSearchDocument>(params: {
  document: PreparedProduct<T>;
  matchedTerms: string[];
  query: string;
  fuzzyNameScore: number;
}) {
  const { document, matchedTerms, query, fuzzyNameScore } = params;

  if (document.normalizedName.includes(normalizeText(query))) {
    return 'Strong name match';
  }

  const tagMatches = matchedTerms.filter((term) => document.tagSet.has(term));
  if (tagMatches.length > 0) {
    return `Matched tags: ${tagMatches.slice(0, 2).join(', ')}`;
  }

  if (matchedTerms.length > 0) {
    return `Matched ${matchedTerms.slice(0, 3).join(', ')}`;
  }

  if (fuzzyNameScore >= 0.24) {
    return 'Close fuzzy name match';
  }

  return 'Relevant based on product profile';
}

export function rankProductsBySearch<T extends ProductSearchDocument>(
  products: T[],
  query: string,
): Array<SearchRankedResult<T>> {
  const trimmedQuery = query.trim();
  if (!trimmedQuery) {
    return products.map((product) => ({
      product,
      score: 0,
      matchedTerms: [],
      reason: 'Featured result',
    }));
  }

  const corpus = buildPreparedCorpus(products);
  const queryWeights = buildExpandedQueryWeights(trimmedQuery);
  const queryTrigrams = toTrigrams(trimmedQuery);

  return corpus.documents
    .map((document) => {
      let score = 0;
      const matchedTerms: string[] = [];

      for (const [token, queryWeight] of Array.from(queryWeights.entries())) {
        const tf = document.tokenWeights.get(token) || 0;
        if (!tf) {
          continue;
        }

        matchedTerms.push(token);
        score += queryWeight * bm25Score(tf, document.docLength, corpus.averageDocLength, corpus.idfByToken.get(token) || 1);
      }

      const fuzzyNameScore = trigramSimilarity(queryTrigrams, document.nameTrigrams);
      const fuzzyTextScore = trigramSimilarity(queryTrigrams, document.textTrigrams);
      const exactNameMatch = document.normalizedName.includes(normalizeText(trimmedQuery)) ? 1 : 0;
      const exactTextMatch = document.normalizedText.includes(normalizeText(trimmedQuery)) ? 1 : 0;
      const tagMatchBoost = matchedTerms.filter((token) => document.tagSet.has(token)).length * 1.35;

      score += exactNameMatch * 5.1;
      score += exactTextMatch * 1.9;
      score += fuzzyNameScore * 3.2;
      score += fuzzyTextScore * 1.1;
      score += tagMatchBoost;
      score += document.popularity * 0.95;

      if ((document.product.stock || 0) <= 0) {
        score -= 3;
      }

      const uniqueMatchedTerms = Array.from(new Set(matchedTerms)).slice(0, 4);
      const relevant =
        uniqueMatchedTerms.length > 0 ||
        exactNameMatch > 0 ||
        exactTextMatch > 0 ||
        fuzzyNameScore >= 0.18 ||
        fuzzyTextScore >= 0.12;

      if (!relevant) {
        return null;
      }

      return {
        product: document.product,
        score,
        matchedTerms: uniqueMatchedTerms,
        reason: describeSearchReason({
          document,
          matchedTerms: uniqueMatchedTerms,
          query: trimmedQuery,
          fuzzyNameScore,
        }),
      } satisfies SearchRankedResult<T>;
    })
    .filter((result): result is SearchRankedResult<T> => Boolean(result))
    .sort((left, right) => right.score - left.score);
}

function describeRecommendation<T extends ProductSearchDocument>(params: {
  current: PreparedProduct<T>;
  candidate: PreparedProduct<T>;
  sharedTags: string[];
  contentSimilarity: number;
  coPurchaseSimilarity: number;
  cartAffinity: number;
}) {
  const { current, candidate, sharedTags, contentSimilarity, coPurchaseSimilarity, cartAffinity } = params;

  if (coPurchaseSimilarity >= 0.18) {
    return {
      badge: 'Often bought',
      reason: `Members frequently add this together with ${current.product.name.toLowerCase()}.`,
    };
  }

  if (cartAffinity >= 0.22) {
    return {
      badge: 'Cart fit',
      reason: 'Matches the rest of the basket and helps complete the meal-prep flow.',
    };
  }

  if (sharedTags.includes('protein')) {
    return {
      badge: 'Protein match',
      reason: `Adds a protein-forward companion to ${current.product.name.toLowerCase()}.`,
    };
  }

  if (sharedTags.includes('breakfast') || sharedTags.includes('smoothie')) {
    return {
      badge: 'Routine match',
      reason: `Fits the same breakfast and recovery routine as ${current.product.name.toLowerCase()}.`,
    };
  }

  if (sharedTags.length > 0) {
    return {
      badge: 'Strong match',
      reason: `Shares ${sharedTags.slice(0, 2).join(' and ')} cues with ${current.product.name.toLowerCase()}.`,
    };
  }

  if (contentSimilarity >= 0.3) {
    return {
      badge: 'Similar profile',
      reason: `Very similar product profile and use-case to ${current.product.name.toLowerCase()}.`,
    };
  }

  if (candidate.product.category === current.product.category) {
    return {
      badge: 'Same aisle',
      reason: `Belongs to the same restock pattern as ${current.product.name.toLowerCase()}.`,
    };
  }

  return {
    badge: 'Popular add-on',
    reason: 'High-rated add-on that rounds out the basket cleanly.',
  };
}

export function rankProductRecommendations<T extends ProductSearchDocument>(params: {
  currentProductId: string;
  products: T[];
  orders?: OrderSignal[];
  cartProductIds?: string[];
  limit?: number;
}): Array<RecommendationResult<T>> {
  const corpus = buildPreparedCorpus(params.products);
  const current = corpus.byId.get(params.currentProductId);

  if (!current) {
    return [];
  }

  const signals = buildCoPurchaseSignals(params.orders || []);
  const cartIds = (params.cartProductIds || []).filter(Boolean);
  const cartDocuments = cartIds
    .map((productId) => corpus.byId.get(productId))
    .filter((document): document is PreparedProduct<T> => Boolean(document));

  return corpus.documents
    .filter((candidate) => candidate.product._id !== current.product._id && !cartIds.includes(candidate.product._id))
    .map((candidate) => {
      const contentSimilarity = cosineSimilarity(current, candidate);
      const coPurchaseSimilarity = coPurchaseScore(current.product._id, candidate.product._id, signals);
      const cartAffinity =
        cartDocuments.length === 0
          ? 0
          : cartDocuments.reduce((sum, cartDocument) => {
              const relationship = Math.max(
                cosineSimilarity(cartDocument, candidate),
                coPurchaseScore(cartDocument.product._id, candidate.product._id, signals),
              );
              return sum + relationship;
            }, 0) / cartDocuments.length;
      const priceAffinity =
        1 -
        clamp(
          Math.abs(candidate.product.price - current.product.price) /
            Math.max(candidate.product.price, current.product.price, 1),
          0,
          1,
        );
      const sharedTags = Array.from(current.tagSet).filter((tag) => candidate.tagSet.has(tag));
      const categoryBoost = candidate.product.category === current.product.category ? 0.14 : 0;

      let score =
        contentSimilarity * 0.5 +
        coPurchaseSimilarity * 0.24 +
        cartAffinity * 0.14 +
        candidate.popularity * 0.07 +
        priceAffinity * 0.05 +
        categoryBoost +
        Math.min(sharedTags.length, 3) * 0.025;

      if ((candidate.product.stock || 0) <= 0) {
        score -= 1.5;
      }

      const explanation = describeRecommendation({
        current,
        candidate,
        sharedTags,
        contentSimilarity,
        coPurchaseSimilarity,
        cartAffinity,
      });

      return {
        product: candidate.product,
        score,
        reason: explanation.reason,
        badge: explanation.badge,
      } satisfies RecommendationResult<T>;
    })
    .filter((item) => item.score > 0.08)
    .sort((left, right) => right.score - left.score)
    .slice(0, params.limit || 3);
}

function countEventsWithinDays(values: Array<DateLike>, startDays: number, endDays = 0, now = Date.now()) {
  return values.filter((value) => {
    const timestamp = toTimestamp(value);
    if (!timestamp) {
      return false;
    }

    const distance = (now - timestamp) / MS_PER_DAY;
    return distance >= endDays && distance < startDays;
  }).length;
}

function resolveMembershipStatus(membership: ChurnMemberInput['membership']) {
  if (!membership?.status) {
    return 'none';
  }

  const daysRemaining = daysUntil(membership.endDate);
  if (membership.status === 'active' && typeof daysRemaining === 'number' && daysRemaining < 0) {
    return 'expired';
  }

  return membership.status;
}

function computeProfileStrength(member: ChurnMemberInput) {
  const fields = [
    member.onboardingCompleted ? 1 : 0,
    member.activityLevel ? 1 : 0,
    typeof member.trainingDaysPerWeek === 'number' ? 1 : 0,
    member.fitnessGoal ? 1 : 0,
    member.membership?.planName ? 1 : 0,
  ];

  return fields.reduce((sum, value) => sum + value, 0) / fields.length;
}

export function predictMemberChurn(member: ChurnMemberInput): ChurnPrediction {
  const now = Date.now();
  const membershipStatus = resolveMembershipStatus(member.membership);
  const attendanceDates = (member.attendance || [])
    .map((entry) => entry.checkedInAt || null)
    .filter(Boolean) as Array<DateLike>;
  const paidOrders = (member.orders || []).filter((order) => order.paymentStatus === 'paid');
  const paidOrderDates = paidOrders.map((order) => order.createdAt || null).filter(Boolean) as Array<DateLike>;
  const workoutDates = (member.workouts || []).map((entry) => entry.startedAt || null).filter(Boolean) as Array<DateLike>;

  const lastCheckInAt = attendanceDates
    .map((value) => toTimestamp(value))
    .filter((value): value is number => Boolean(value))
    .sort((left, right) => right - left)[0];

  const daysSinceLastCheckIn = lastCheckInAt ? Math.floor((now - lastCheckInAt) / MS_PER_DAY) : null;
  const checkInsLast30 = countEventsWithinDays(attendanceDates, 30, 0, now);
  const checkInsPrev30 = countEventsWithinDays(attendanceDates, 60, 30, now);
  const checkInsLast7 = countEventsWithinDays(attendanceDates, 7, 0, now);
  const flaggedLast30 = (member.attendance || []).filter((entry) => {
    const age = daysSince(entry.checkedInAt, now);
    return age !== null && age < 30 && entry.isFlagged;
  }).length;
  const lifetimeValue = paidOrders.reduce((sum, order) => sum + Number(order.total || 0), 0);
  const paidOrdersLast90 = countEventsWithinDays(paidOrderDates, 90, 0, now);
  const daysSinceLastPaidOrder =
    paidOrderDates
      .map((value) => daysSince(value, now))
      .filter((value): value is number => value !== null)
      .sort((left, right) => left - right)[0] ?? null;
  const daysUntilRenewal = daysUntil(member.membership?.endDate, now);
  const profileStrength = computeProfileStrength(member);
  const workoutsLast30 = countEventsWithinDays(workoutDates, 30, 0, now);

  const inactivitySignal = clamp((daysSinceLastCheckIn ?? 45) / 21, 0, 2.5);
  const lowAttendanceSignal = clamp((6 - checkInsLast30) / 6, 0, 1.3);
  const attendanceDropSignal =
    checkInsPrev30 <= 0 ? (checkInsLast30 <= 1 ? 0.45 : 0) : clamp((checkInsPrev30 - checkInsLast30) / checkInsPrev30, 0, 1.4);
  const renewalPressureSignal =
    membershipStatus === 'none'
      ? 1.2
      : clamp((14 - Math.max(daysUntilRenewal ?? 0, 0)) / 14, 0, 1.6);
  const freezeUsageSignal = clamp(
    (member.membership?.freezeDaysUsed || 0) / Math.max(member.membership?.maxFreezeDays || 14, 1),
    0,
    1.25,
  );
  const flaggedSignal = clamp(flaggedLast30 / Math.max(checkInsLast30, 1), 0, 1);
  const orderInactivitySignal =
    lifetimeValue <= 0 ? 0.18 : clamp((daysSinceLastPaidOrder ?? 75) / 60, 0, 1.4);
  const autoRenewSignal = member.membership?.autoRenew ? 1 : 0;
  const paidOrderMomentum = clamp(paidOrdersLast90 / 4, 0, 1.2);
  const loyaltySignal = clamp(Math.log10(lifetimeValue + 1) / 3.4, 0, 1.15);
  const profileSignal = clamp(profileStrength, 0, 1);
  const workoutSignal = clamp(workoutsLast30 / 4, 0, 1.1);
  const streakSignal = clamp(checkInsLast7 / 3, 0, 1);

  const contributions = [
    { label: 'No recent gym check-in', value: inactivitySignal * 1.45 },
    { label: 'Low 30-day attendance', value: lowAttendanceSignal * 1.08 },
    { label: 'Attendance trending down', value: attendanceDropSignal * 0.92 },
    { label: 'Renewal window is close', value: renewalPressureSignal * 0.96 },
    { label: 'Heavy freeze usage', value: freezeUsageSignal * 0.52 },
    { label: 'Flagged attendance behavior', value: flaggedSignal * 0.24 },
    { label: 'No recent paid orders', value: orderInactivitySignal * 0.38 },
    { label: 'Auto-renew enabled', value: autoRenewSignal * -0.55 },
    { label: 'Recent store purchases', value: paidOrderMomentum * -0.34 },
    { label: 'High lifetime value', value: loyaltySignal * -0.25 },
    { label: 'Profile is complete', value: profileSignal * -0.42 },
    { label: 'Recent workout momentum', value: workoutSignal * -0.22 },
    { label: 'Current week streak', value: streakSignal * -0.19 },
  ];

  let logit = -0.45;
  for (const contribution of contributions) {
    logit += contribution.value;
  }

  let riskScore = 1 / (1 + Math.exp(-clamp(logit, -10, 10)));

  if (membershipStatus === 'cancelled') {
    riskScore = Math.max(riskScore, 0.98);
  } else if (membershipStatus === 'expired') {
    riskScore = Math.max(riskScore, 0.95);
  } else if (membershipStatus === 'none') {
    riskScore = Math.max(riskScore, 0.9);
  } else if (membershipStatus === 'frozen') {
    riskScore = Math.max(riskScore, 0.72);
  }

  const riskLabel: ChurnPrediction['riskLabel'] =
    riskScore >= 0.72 ? 'high' : riskScore >= 0.46 ? 'medium' : 'low';

  const confidence = clamp(
    0.5 +
      (member.membership ? 0.14 : 0) +
      Math.min(attendanceDates.length, 12) / 60 +
      Math.min(paidOrders.length, 8) / 70 +
      (workoutDates.length > 0 ? 0.06 : 0),
    0.5,
    0.94,
  );

  const primaryDrivers = contributions
    .filter((entry) => entry.value > 0.12)
    .sort((left, right) => right.value - left.value)
    .slice(0, 3)
    .map((entry) => entry.label);

  const recommendedAction =
    membershipStatus === 'cancelled' || membershipStatus === 'expired'
      ? 'Send a win-back renewal offer with a trainer callback.'
      : daysUntilRenewal !== null && daysUntilRenewal <= 7
        ? 'Send a renewal reminder with plan benefits before the membership ends.'
        : checkInsLast30 <= 2
          ? 'Trigger a comeback flow with a 7-day training plan and coach check-in.'
          : checkInsPrev30 > checkInsLast30
            ? 'Reach out early with an accountability nudge before the drop compounds.'
            : 'Keep a light-touch retention message and monitor weekly.';

  return {
    riskScore: Number(riskScore.toFixed(3)),
    riskLabel,
    confidence: Number(confidence.toFixed(3)),
    recommendedAction,
    primaryDrivers,
    snapshot: {
      membershipStatus,
      daysUntilRenewal,
      daysSinceLastCheckIn,
      checkInsLast30,
      paidOrdersLast90,
      lifetimeValue,
      profileStrength: Number(profileStrength.toFixed(2)),
    },
  };
}
