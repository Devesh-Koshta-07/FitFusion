import { Router, Response } from 'express';
import { Product, Order, Review, Wishlist } from '../models/Shop';
import { isDatabaseAvailable } from '../config/db';
import {
  createOrder as createLocalOrder,
  createProduct as createLocalProduct,
  createReview as createLocalReview,
  getLocalDataSnapshot,
  getOrderForUser as getLocalOrderForUser,
  getProductById as getLocalProductById,
  getProductBySlug as getLocalProductBySlug,
  listOrders as listLocalOrders,
  listProductReviews as listLocalProductReviews,
  listProducts as listLocalProducts,
  updateOrderStatus as updateLocalOrderStatus,
  updateProduct as updateLocalProduct,
} from '../services/localData';
import { buildProductSlug } from '@shared/storefront';
import { AuthRequest, authenticate, authorize } from '../middleware/auth';
import { rankProductsBySearch, rankProductRecommendations } from '../services/ml';

const router = Router();

function formatProduct(product: any) {
  if (!product) {
    return null;
  }

  return {
    _id: String(product._id),
    slug: product.slug || buildProductSlug(product.name),
    name: product.name,
    brand: product.brand,
    description: product.description,
    shortDescription: product.shortDescription,
    category: product.category,
    price: product.price,
    compareAtPrice: product.compareAtPrice,
    images: Array.isArray(product.images) ? product.images : [],
    variants: Array.isArray(product.variants) ? product.variants : [],
    stock: product.stock,
    sku: product.sku,
    rating: product.rating,
    reviewCount: product.reviewCount,
    isActive: Boolean(product.isActive),
    tags: Array.isArray(product.tags) ? product.tags : [],
    subscriptionAvailable: Boolean(product.subscriptionAvailable),
    unitLabel: product.unitLabel,
    origin: product.origin,
    highlights: Array.isArray(product.highlights) ? product.highlights : [],
    nutritionHighlights: Array.isArray(product.nutritionHighlights) ? product.nutritionHighlights : [],
    createdAt: product.createdAt instanceof Date ? product.createdAt.toISOString() : product.createdAt,
    updatedAt: product.updatedAt instanceof Date ? product.updatedAt.toISOString() : product.updatedAt,
  };
}

function formatReview(review: any) {
  if (!review) {
    return null;
  }

  const localAuthorName = typeof review.authorName === 'string' ? review.authorName.trim() : '';
  const [firstName = 'FitFusion', ...rest] = localAuthorName.split(' ');
  const lastName = rest.join(' ').trim() || 'Shopper';
  const populatedUser = review.userId;

  return {
    _id: String(review._id),
    rating: Number(review.rating || 0),
    text: review.text || '',
    isVerified: review.isVerified !== false,
    createdAt: review.createdAt instanceof Date ? review.createdAt.toISOString() : review.createdAt,
    user: populatedUser && typeof populatedUser === 'object'
      ? {
          id: String(populatedUser._id || populatedUser.id),
          firstName: populatedUser.firstName || firstName,
          lastName: populatedUser.lastName || lastName,
        }
      : {
          id: String(review.userId || 'local-review'),
          firstName,
          lastName,
        },
  };
}

type FormattedProduct = NonNullable<ReturnType<typeof formatProduct>>;

async function loadCatalogWithFallback() {
  if (!isDatabaseAvailable()) {
    const localProducts = await listLocalProducts({ page: 1, limit: 300 });
    return localProducts.products.map((product) => formatProduct(product)).filter(Boolean) as FormattedProduct[];
  }

  const databaseProducts = await Product.find({ isActive: true }).sort({ createdAt: -1 }).limit(300);
  if (databaseProducts.length > 0) {
    return databaseProducts.map((product) => formatProduct(product)).filter(Boolean) as FormattedProduct[];
  }

  const localProducts = await listLocalProducts({ page: 1, limit: 300 });
  return localProducts.products.map((product) => formatProduct(product)).filter(Boolean) as FormattedProduct[];
}

async function loadOrderSignalsWithFallback() {
  if (!isDatabaseAvailable()) {
    const snapshot = await getLocalDataSnapshot();
    return snapshot.orders;
  }

  const orders = await Order.find({})
    .select('items paymentStatus status createdAt')
    .sort({ createdAt: -1 })
    .limit(1000)
    .lean();

  return orders.map((order) => ({
    ...order,
    items: Array.isArray(order.items)
      ? order.items.map((item) => ({
          productId: String(item.productId),
          quantity: item.quantity,
        }))
      : [],
  }));
}

function formatOrder(order: any) {
  if (!order) {
    return null;
  }

  return {
    _id: String(order._id),
    userId: String(order.userId),
    items: Array.isArray(order.items) ? order.items : [],
    subtotal: order.subtotal,
    discount: order.discount,
    total: order.total,
    status: order.status,
    paymentStatus: order.paymentStatus,
    paymentId: order.paymentId,
    shippingAddress: order.shippingAddress,
    couponCode: order.couponCode,
    estimatedDelivery:
      order.estimatedDelivery instanceof Date ? order.estimatedDelivery.toISOString() : order.estimatedDelivery,
    deliveredAt: order.deliveredAt instanceof Date ? order.deliveredAt.toISOString() : order.deliveredAt,
    createdAt: order.createdAt instanceof Date ? order.createdAt.toISOString() : order.createdAt,
    updatedAt: order.updatedAt instanceof Date ? order.updatedAt.toISOString() : order.updatedAt,
    user: order.user || null,
  };
}

// GET /api/v1/shop/products
router.get('/products', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { category, search, page = '1', limit = '20' } = req.query;
    const resolvedPage = parseInt(page as string, 10);
    const resolvedLimit = parseInt(limit as string, 10);
    const catalog = await loadCatalogWithFallback();
    const categoryFilter = typeof category === 'string' ? category : '';
    const searchQuery = typeof search === 'string' ? search.trim() : '';

    let filteredProducts = catalog;
    if (categoryFilter) {
      filteredProducts = filteredProducts.filter((product) => product.category === categoryFilter);
    }

    const rankedProducts = searchQuery
      ? rankProductsBySearch(filteredProducts, searchQuery).map((result) => result.product)
      : [...filteredProducts].sort((left, right) => {
          const rightTimestamp = new Date(right.createdAt || 0).getTime();
          const leftTimestamp = new Date(left.createdAt || 0).getTime();
          return rightTimestamp - leftTimestamp;
        });

    const total = rankedProducts.length;
    const skip = (resolvedPage - 1) * resolvedLimit;
    res.json({
      products: rankedProducts.slice(skip, skip + resolvedLimit),
      total,
      page: resolvedPage,
      totalPages: Math.max(Math.ceil(total / resolvedLimit), 1),
    });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } });
  }
});

// GET /api/v1/shop/products/:id
router.get('/products/slug/:slug', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!isDatabaseAvailable()) {
      const product = await getLocalProductBySlug(req.params.slug);
      if (!product) {
        res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Product not found', status: 404 } });
        return;
      }
      const reviews = await listLocalProductReviews(product._id, 20);
      res.json({ product: formatProduct(product), reviews: reviews.map((review) => formatReview(review)) });
      return;
    }

    const product = await Product.findOne({ slug: req.params.slug, isActive: true });
    if (!product) {
      const fallbackProduct = await getLocalProductBySlug(req.params.slug);
      if (!fallbackProduct) {
        res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Product not found', status: 404 } });
        return;
      }

      const fallbackReviews = await listLocalProductReviews(fallbackProduct._id, 20);
      res.json({
        product: formatProduct(fallbackProduct),
        reviews: fallbackReviews.map((review) => formatReview(review)),
      });
      return;
    }

    const reviews = await Review.find({ productId: product._id })
      .populate('userId', 'firstName lastName')
      .sort({ createdAt: -1 })
      .limit(10);
    res.json({ product: formatProduct(product), reviews: reviews.map((review) => formatReview(review)) });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } });
  }
});

// GET /api/v1/shop/products/:id
router.get('/products/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!isDatabaseAvailable()) {
      const product = await getLocalProductById(req.params.id);
      if (!product) {
        res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Product not found', status: 404 } });
        return;
      }
      const reviews = await listLocalProductReviews(req.params.id, 20);
      res.json({ product: formatProduct(product), reviews: reviews.map((review) => formatReview(review)) });
      return;
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
      const fallbackProduct = await getLocalProductById(req.params.id);
      if (!fallbackProduct) {
        res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Product not found', status: 404 } });
        return;
      }

      const fallbackReviews = await listLocalProductReviews(req.params.id, 20);
      res.json({ product: formatProduct(fallbackProduct), reviews: fallbackReviews.map((review) => formatReview(review)) });
      return;
    }

    const reviews = await Review.find({ productId: req.params.id })
      .populate('userId', 'firstName lastName')
      .sort({ createdAt: -1 })
      .limit(10);
    res.json({ product: formatProduct(product), reviews: reviews.map((review) => formatReview(review)) });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } });
  }
});

// GET /api/v1/shop/products/:id/recommendations
router.get('/products/:id/recommendations', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const cartProductIds =
      typeof req.query.cart === 'string'
        ? req.query.cart
            .split(',')
            .map((value) => value.trim())
            .filter(Boolean)
        : [];

    const catalog = await loadCatalogWithFallback();
    const product = catalog.find((candidate) => candidate._id === req.params.id);

    if (!product) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Product not found', status: 404 } });
      return;
    }

    const orderSignals = await loadOrderSignalsWithFallback();
    const selectedRecommendations = rankProductRecommendations({
      currentProductId: product._id,
      products: catalog,
      orders: orderSignals,
      cartProductIds,
      limit: 3,
    });

    res.json({
      recommendations: selectedRecommendations.map((item) => ({
        product: item.product,
        reason: item.reason,
        badge: item.badge,
      })),
    });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } });
  }
});

// POST /api/v1/shop/products (Admin)
router.post('/products', authenticate, authorize('admin'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const payload = {
      ...req.body,
      slug: req.body.slug || buildProductSlug(String(req.body.name || 'product')),
      images: Array.isArray(req.body.images) ? req.body.images : [],
      highlights: Array.isArray(req.body.highlights) ? req.body.highlights : [],
      nutritionHighlights: Array.isArray(req.body.nutritionHighlights) ? req.body.nutritionHighlights : [],
      tags: Array.isArray(req.body.tags) ? req.body.tags : [],
    };

    if (!isDatabaseAvailable()) {
      res.status(201).json({ product: formatProduct(await createLocalProduct(payload)) });
      return;
    }

    const product = await Product.create(payload);
    res.status(201).json({ product: formatProduct(product) });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } });
  }
});

// PUT /api/v1/shop/products/:id (Admin)
router.put('/products/:id', authenticate, authorize('admin'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const payload = {
      ...req.body,
      slug: req.body.slug || (req.body.name ? buildProductSlug(String(req.body.name)) : undefined),
      images: Array.isArray(req.body.images) ? req.body.images : undefined,
      highlights: Array.isArray(req.body.highlights) ? req.body.highlights : undefined,
      nutritionHighlights: Array.isArray(req.body.nutritionHighlights) ? req.body.nutritionHighlights : undefined,
      tags: Array.isArray(req.body.tags) ? req.body.tags : undefined,
    };

    if (!isDatabaseAvailable()) {
      const product = await updateLocalProduct(req.params.id, payload);
      if (!product) {
        res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Product not found', status: 404 } });
        return;
      }
      res.json({ product: formatProduct(product) });
      return;
    }

    const product = await Product.findByIdAndUpdate(req.params.id, payload, { new: true });
    if (!product) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Product not found', status: 404 } });
      return;
    }
    res.json({ product: formatProduct(product) });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } });
  }
});

// POST /api/v1/shop/orders
router.post('/orders', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { items, shippingAddress, couponCode, paymentId } = req.body;

    if (!isDatabaseAvailable()) {
      const order = await createLocalOrder({
        userId: req.user!.id,
        items,
        shippingAddress,
        couponCode,
        paymentId: paymentId || `order_${Date.now()}`,
      });
      res.status(201).json({ order: formatOrder(order) });
      return;
    }

    let subtotal = 0;
    const orderItems = [];
    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product || product.stock < item.quantity) {
        res.status(400).json({
          error: { code: 'OUT_OF_STOCK', message: `${product?.name || 'Product'} is out of stock`, status: 400 },
        });
        return;
      }

      orderItems.push({
        productId: product._id,
        name: product.name,
        price: product.price,
        quantity: item.quantity,
        variant: item.variant,
      });
      subtotal += product.price * item.quantity;
      product.stock -= item.quantity;
      await product.save();
    }

    const order = await Order.create({
      userId: req.user!.id,
      items: orderItems,
      subtotal,
      discount: 0,
      total: subtotal,
      paymentStatus: paymentId ? 'paid' : 'pending',
      paymentId: paymentId || `order_${Date.now()}`,
      shippingAddress,
      couponCode,
      estimatedDelivery: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    res.status(201).json({ order: formatOrder(order) });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } });
  }
});

// GET /api/v1/shop/orders
router.get('/orders', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!isDatabaseAvailable()) {
      const result = await listLocalOrders({ userId: req.user!.id });
      res.json({ orders: result.orders.map((order) => formatOrder(order)) });
      return;
    }

    const orders = await Order.find({ userId: req.user!.id }).sort({ createdAt: -1 });
    res.json({ orders: orders.map((order) => formatOrder(order)) });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } });
  }
});

// GET /api/v1/shop/orders/:id
router.get('/orders/:id', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!isDatabaseAvailable()) {
      const order = await getLocalOrderForUser(req.params.id, req.user!.id);
      if (!order) {
        res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Order not found', status: 404 } });
        return;
      }

      res.json({ order: formatOrder(order) });
      return;
    }

    const order = await Order.findOne({ _id: req.params.id, userId: req.user!.id });
    if (!order) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Order not found', status: 404 } });
      return;
    }
    res.json({ order: formatOrder(order) });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } });
  }
});

// PATCH /api/v1/shop/orders/:id/status (Admin)
router.patch('/orders/:id/status', authenticate, authorize('admin'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!isDatabaseAvailable()) {
      const order = await updateLocalOrderStatus(req.params.id, req.body.status);
      res.json({ order: formatOrder(order) });
      return;
    }

    const order = await Order.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
    res.json({ order: formatOrder(order) });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } });
  }
});

// POST /api/v1/shop/reviews
router.post('/reviews', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { productId, orderId, rating, text } = req.body;

    if (!isDatabaseAvailable()) {
      try {
        const review = await createLocalReview({
          userId: req.user!.id,
          productId,
          orderId,
          rating,
          text,
        });
        res.status(201).json({ review: formatReview(review) });
      } catch (error) {
        if (error instanceof Error && error.message === 'REVIEW_NOT_ALLOWED') {
          res.status(403).json({
            error: { code: 'REVIEW_NOT_ALLOWED', message: 'Can only review delivered purchases', status: 403 },
          });
          return;
        }

        if (error instanceof Error && error.message === 'PRODUCT_NOT_FOUND') {
          res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Product not found', status: 404 } });
          return;
        }

        throw error;
      }
      return;
    }

    const order = await Order.findOne({ _id: orderId, userId: req.user!.id, status: 'delivered' });
    if (!order) {
      res.status(403).json({
        error: { code: 'REVIEW_NOT_ALLOWED', message: 'Can only review delivered purchases', status: 403 },
      });
      return;
    }

    const review = await Review.create({ userId: req.user!.id, productId, orderId, rating, text });
    const allReviews = await Review.find({ productId });
    const avgRating = allReviews.reduce((sum, existingReview) => sum + existingReview.rating, 0) / allReviews.length;
    await Product.findByIdAndUpdate(productId, { rating: Math.round(avgRating * 10) / 10, reviewCount: allReviews.length });

    const populatedReview = await Review.findById(review._id).populate('userId', 'firstName lastName');
    res.status(201).json({ review: formatReview(populatedReview || review) });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } });
  }
});

// GET /api/v1/shop/wishlist
router.get('/wishlist', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!isDatabaseAvailable()) {
      res.json({ products: [] });
      return;
    }

    const wishlist = await Wishlist.findOne({ userId: req.user!.id }).populate('products');
    res.json({ products: wishlist?.products || [] });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } });
  }
});

// POST /api/v1/shop/wishlist/:productId
router.post('/wishlist/:productId', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!isDatabaseAvailable()) {
      res.json({ message: 'Added to wishlist' });
      return;
    }

    await Wishlist.findOneAndUpdate(
      { userId: req.user!.id },
      { $addToSet: { products: req.params.productId } },
      { upsert: true, new: true },
    );
    res.json({ message: 'Added to wishlist' });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } });
  }
});

// DELETE /api/v1/shop/wishlist/:productId
router.delete('/wishlist/:productId', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!isDatabaseAvailable()) {
      res.json({ message: 'Removed from wishlist' });
      return;
    }

    await Wishlist.findOneAndUpdate({ userId: req.user!.id }, { $pull: { products: req.params.productId } });
    res.json({ message: 'Removed from wishlist' });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } });
  }
});

export default router;
