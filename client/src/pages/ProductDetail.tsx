import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'wouter';
import { CheckCircle2, ChevronLeft, Minus, Plus, ShieldCheck, Star } from 'lucide-react';
import api from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useStore } from '@/contexts/StoreContext';
import { GradientMesh } from '@/components/GradientMesh';
import { ProductCard } from '@/components/ProductCard';
import Seo from '@/components/Seo';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { useGuardedCart } from '@/hooks/useGuardedCart';
import { SITE_NAME, buildAbsoluteUrl } from '@/lib/site';
import {
  type StoreRecommendation,
  type StorefrontProduct,
  type StorefrontReview,
  buildProductHref,
  formatCurrency,
  formatDate,
  getCollectionLabel,
  getProductPrimaryImage,
} from '@/lib/storefront';

interface ProductDetailProps {
  slug: string;
}

function getErrorMessage(error: unknown, fallback: string) {
  if (typeof error === 'object' && error !== null) {
    const axiosError = error as { message?: string; response?: { data?: { error?: { message?: string } } } };
    return axiosError.response?.data?.error?.message || axiosError.message || fallback;
  }
  return fallback;
}

function averageRating(reviews: StorefrontReview[]) {
  if (reviews.length === 0) {
    return 0;
  }
  return reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
}

export default function ProductDetail({ slug }: ProductDetailProps) {
  const { isAuthenticated } = useAuth();
  const { cart, addToCart } = useStore();
  const guardedAddToCart = useGuardedCart(addToCart);
  const [product, setProduct] = useState<StorefrontProduct | null>(null);
  const [reviews, setReviews] = useState<StorefrontReview[]>([]);
  const [recommendations, setRecommendations] = useState<StoreRecommendation[]>([]);
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reviewForm, setReviewForm] = useState({ rating: '5', text: '' });
  const [submittingReview, setSubmittingReview] = useState(false);
  const [eligibleOrderId, setEligibleOrderId] = useState('');

  const cartIds = useMemo(() => cart.map((item) => item.productId).join(','), [cart]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError('');
    setNotice('');

    void api
      .get<{ product: StorefrontProduct; reviews: StorefrontReview[] }>(`/shop/products/slug/${slug}`)
      .then((response) => {
        if (!mounted) {
          return;
        }
        setProduct(response.data.product);
        setReviews(response.data.reviews || []);
        setActiveImage(0);
      })
      .catch((loadError) => {
        if (mounted) {
          setError(getErrorMessage(loadError, 'Could not load this product.'));
        }
      })
      .finally(() => {
        if (mounted) {
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!product?._id) {
      setRecommendations([]);
      return;
    }

    let mounted = true;
    void api
      .get<{ recommendations: StoreRecommendation[] }>(`/shop/products/${product._id}/recommendations`, {
        params: {
          cart: cartIds || undefined,
        },
      })
      .then((response) => {
        if (mounted) {
          setRecommendations(response.data.recommendations || []);
        }
      })
      .catch(() => {
        if (mounted) {
          setRecommendations([]);
        }
      });

    return () => {
      mounted = false;
    };
  }, [cartIds, product?._id]);

  useEffect(() => {
    if (!isAuthenticated || !product?._id) {
      setEligibleOrderId('');
      return;
    }

    let mounted = true;
    void api
      .get<{ orders: Array<{ _id: string; status: string; items: Array<{ productId?: string }> }> }>('/shop/orders')
      .then((response) => {
        if (!mounted) {
          return;
        }

        const delivered = (response.data.orders || []).find((order) => {
          if (order.status !== 'delivered') {
            return false;
          }
          return order.items.some((item) => String(item.productId || '') === product._id);
        });

        setEligibleOrderId(delivered?._id || '');
      })
      .catch(() => {
        if (mounted) {
          setEligibleOrderId('');
        }
      });

    return () => {
      mounted = false;
    };
  }, [isAuthenticated, product?._id]);

  const displayedImages = product?.images?.length ? product.images : [getProductPrimaryImage({ images: [], name: product?.name || 'Product' })];
  const activeImageUrl = displayedImages[Math.min(activeImage, displayedImages.length - 1)] || displayedImages[0];
  const avg = averageRating(reviews) || product?.rating || 0;
  const reviewCount = reviews.length || product?.reviewCount || 0;

  const handleAddToCart = () => {
    if (!product) {
      return;
    }
    const added = guardedAddToCart(product, quantity);
    if (added) {
      setNotice(`${product.name} added to your cart.`);
    }
  };

  const submitReview = async () => {
    if (!product) {
      return;
    }

    if (!isAuthenticated) {
      setError('Sign in to post a product review.');
      return;
    }

    if (!reviewForm.text.trim()) {
      setError('Write a quick review before submitting.');
      return;
    }

    if (!eligibleOrderId) {
      setError('Only delivered purchases can be reviewed from this account.');
      return;
    }

    setSubmittingReview(true);
    setError('');
    setNotice('');
    try {
      await api.post('/shop/reviews', {
        productId: product._id,
        orderId: eligibleOrderId,
        rating: Number(reviewForm.rating) || 5,
        text: reviewForm.text.trim(),
      });
      const refreshed = await api.get<{ product: StorefrontProduct; reviews: StorefrontReview[] }>(`/shop/products/slug/${slug}`);
      setReviews(refreshed.data.reviews || []);
      setReviewForm({ rating: '5', text: '' });
      setNotice('Review submitted.');
    } catch (reviewError) {
      setError(getErrorMessage(reviewError, 'Could not submit review.'));
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#071113]">
      <Seo
        title={product ? `${product.name} - ${getCollectionLabel(product.category)}` : 'Product details'}
        description={
          product?.shortDescription ||
          product?.description ||
          'View product details, nutrition highlights, recommendations, and reviews in the FiTusion store.'
        }
        path={product ? buildProductHref(product) : '/store'}
        image={activeImageUrl}
        type="product"
        noIndex={!loading && !product}
        keywords={
          product
            ? `${product.name}, ${product.brand || SITE_NAME}, ${product.category}, fitness store, wellness products`
            : undefined
        }
        structuredData={
          product
            ? {
                "@context": "https://schema.org",
                "@type": "Product",
                name: product.name,
                description: product.shortDescription || product.description,
                image: displayedImages,
                sku: product.sku,
                brand: {
                  "@type": "Brand",
                  name: product.brand || SITE_NAME,
                },
                category: product.category,
                aggregateRating: reviewCount
                  ? {
                      "@type": "AggregateRating",
                      ratingValue: Number(avg.toFixed(1)),
                      reviewCount,
                    }
                  : undefined,
                offers: {
                  "@type": "Offer",
                  priceCurrency: "INR",
                  price: product.price,
                  availability:
                    product.stock > 0
                      ? "https://schema.org/InStock"
                      : "https://schema.org/OutOfStock",
                  url: buildAbsoluteUrl(buildProductHref(product)),
                },
              }
            : undefined
        }
      />
      <GradientMesh variant="subtle" />
      <div className="noise-overlay" />
      <SiteHeader />

      <main className="container relative z-10 pb-16 pt-28">
        <div className="mb-6">
          <Link href="/store" className="inline-flex items-center gap-2 text-sm text-white/60 transition hover:text-white">
            <ChevronLeft className="h-4 w-4" />
            Back to store
          </Link>
        </div>

        {error && <div className="mb-6 rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</div>}
        {notice && (
          <div className="mb-6 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
            {notice}
          </div>
        )}

        {loading ? (
          <div className="h-[480px] animate-pulse rounded-[32px] border border-white/8 bg-white/[0.03]" />
        ) : !product ? (
          <div className="rounded-[32px] border border-white/8 bg-white/[0.03] p-10 text-center text-white/55">
            Product not found.
          </div>
        ) : (
          <>
            <section className="grid gap-8 rounded-[34px] border border-white/8 bg-white/[0.035] p-7 shadow-[0_30px_100px_rgba(0,0,0,0.24)] lg:grid-cols-[1fr_0.95fr]">
              <div>
                <div className="overflow-hidden rounded-[28px] border border-white/8 bg-[#0d1718]">
                  <img src={activeImageUrl} alt={product.name} className="h-[420px] w-full object-cover sm:h-[520px]" />
                </div>
                <div className="mt-4 grid grid-cols-4 gap-3">
                  {displayedImages.map((image, index) => (
                    <button
                      key={`${image}-${index}`}
                      type="button"
                      onClick={() => setActiveImage(index)}
                      className={`overflow-hidden rounded-2xl border ${
                        activeImage === index ? 'border-[#CCFF00]/45' : 'border-white/8'
                      }`}
                    >
                      <img src={image} alt={`${product.name} ${index + 1}`} className="h-20 w-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="inline-flex rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-xs uppercase tracking-[0.22em] text-white/55">
                  {getCollectionLabel(product.category)}
                </div>
                <h1 className="mt-4 text-4xl font-bold text-white font-[Space_Grotesk]">{product.name}</h1>
                <p className="mt-2 text-sm uppercase tracking-[0.2em] text-white/40">{product.brand || 'FiTusion Select'}</p>
                <p className="mt-5 text-sm leading-7 text-white/55">{product.description}</p>

                <div className="mt-5 flex items-center gap-4 text-sm text-white/60">
                  <span className="inline-flex items-center gap-1 text-amber-300">
                    <Star className="h-4 w-4 fill-current" />
                    {avg.toFixed(1)}
                  </span>
                  <span>{reviews.length || product.reviewCount} reviews</span>
                  <span>{product.unitLabel || 'Single unit'}</span>
                  <span>{Math.max(product.stock, 0)} in stock</span>
                </div>

                <div className="mt-6 flex items-end gap-4">
                  <p className="text-4xl font-bold text-white font-[Space_Grotesk]">{formatCurrency(product.price)}</p>
                  {product.compareAtPrice && product.compareAtPrice > product.price && (
                    <p className="pb-1 text-lg text-white/35 line-through">{formatCurrency(product.compareAtPrice)}</p>
                  )}
                </div>

                <div className="mt-6 flex items-center gap-3">
                  <div className="flex items-center gap-2 rounded-full border border-white/8 bg-white/[0.03] px-3 py-2">
                    <button type="button" onClick={() => setQuantity((current) => Math.max(1, current - 1))} className="text-white/60">
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="min-w-6 text-center text-white">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity((current) => Math.min(product.stock || 1, current + 1))}
                      className="text-white/60"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  <button type="button" onClick={handleAddToCart} disabled={product.stock <= 0} className="btn-primary !px-6 !py-3 text-sm disabled:opacity-60">
                    {product.stock <= 0 ? 'Out of stock' : 'Add to cart'}
                  </button>
                  <Link href="/store" className="btn-ghost !px-6 !py-3 text-sm">
                    Visit store
                  </Link>
                </div>

                <div className="mt-8 grid gap-3 sm:grid-cols-2">
                  {product.highlights.slice(0, 4).map((highlight) => (
                    <div key={highlight} className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-3 text-sm text-white/55">
                      {highlight}
                    </div>
                  ))}
                </div>

                <div className="mt-8 rounded-2xl border border-[#CCFF00]/20 bg-[#CCFF00]/10 p-4">
                  <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-[#CCFF00]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Nutrition Snapshot
                  </p>
                  <div className="mt-4 grid gap-2 sm:grid-cols-3">
                    {product.nutritionHighlights.map((item) => (
                      <div key={`${item.label}-${item.value}`} className="rounded-xl border border-[#CCFF00]/20 bg-black/20 px-3 py-2 text-sm text-white/70">
                        <p className="text-xs uppercase tracking-[0.2em] text-white/40">{item.label}</p>
                        <p className="mt-1 font-semibold text-[#CCFF00]">{item.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            <section className="mt-8 grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
              <div className="rounded-[30px] border border-white/8 bg-white/[0.035] p-6 shadow-[0_30px_100px_rgba(0,0,0,0.24)]">
                <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]/75">Customer Reviews</p>
                <h2 className="mt-3 text-2xl font-bold text-white font-[Space_Grotesk]">What shoppers are saying</h2>

                <div className="mt-5 space-y-3">
                  {reviews.length === 0 ? (
                    <p className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-5 text-sm leading-7 text-white/45">
                      No reviews yet.
                    </p>
                  ) : (
                    reviews.map((review) => (
                      <article key={review._id} className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-semibold text-white">
                            {review.user.firstName} {review.user.lastName}
                          </p>
                          <p className="text-xs text-white/35">{formatDate(review.createdAt)}</p>
                        </div>
                        <p className="mt-2 inline-flex items-center gap-1 text-sm text-amber-300">
                          <Star className="h-4 w-4 fill-current" />
                          {review.rating.toFixed(1)}
                        </p>
                        <p className="mt-2 text-sm leading-7 text-white/55">{review.text}</p>
                        {review.isVerified && (
                          <p className="mt-3 inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Verified purchase
                          </p>
                        )}
                      </article>
                    ))
                  )}
                </div>

                <div className="mt-6 rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                  <p className="text-sm font-semibold text-white font-[Space_Grotesk]">Write a review</p>
                  <div className="mt-3 grid gap-3">
                    <select
                      value={reviewForm.rating}
                      onChange={(event) => setReviewForm((current) => ({ ...current, rating: event.target.value }))}
                      className="glass-input px-4 py-3 text-sm text-white"
                    >
                      <option value="5">5 stars</option>
                      <option value="4">4 stars</option>
                      <option value="3">3 stars</option>
                      <option value="2">2 stars</option>
                      <option value="1">1 star</option>
                    </select>
                    <textarea
                      value={reviewForm.text}
                      onChange={(event) => setReviewForm((current) => ({ ...current, text: event.target.value }))}
                      className="glass-input min-h-[110px] px-4 py-3 text-sm text-white placeholder-white/25"
                      placeholder="Share what you liked or what could be better."
                    />
                    <button type="button" onClick={submitReview} disabled={submittingReview} className="btn-primary !px-4 !py-3 text-sm disabled:opacity-60">
                      {submittingReview ? 'Submitting...' : 'Submit review'}
                    </button>
                    {!eligibleOrderId && (
                      <p className="text-xs text-white/35">
                        Review posting unlocks after this product is delivered to your account.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-[30px] border border-white/8 bg-white/[0.035] p-6 shadow-[0_30px_100px_rgba(0,0,0,0.24)]">
                <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]/75">ML Recommendations</p>
                <h2 className="mt-3 text-2xl font-bold text-white font-[Space_Grotesk]">Frequently paired with this item</h2>
                <p className="mt-3 text-sm leading-7 text-white/50">
                  Powered by a hybrid recommendation model that blends product similarity, co-purchase patterns, and
                  cart context.
                </p>

                <div className="mt-6 space-y-4">
                  {recommendations.length === 0 ? (
                    <p className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-5 text-sm leading-7 text-white/45">
                      Recommendation engine is warming up for this item.
                    </p>
                  ) : (
                    recommendations.map((item) => (
                      <div key={item.product._id} className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
                        <div className="grid gap-3 sm:grid-cols-[88px_minmax(0,1fr)]">
                          <img
                            src={getProductPrimaryImage(item.product)}
                            alt={item.product.name}
                            className="h-[88px] w-[88px] rounded-2xl object-cover"
                          />
                          <div className="min-w-0">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <Link href={buildProductHref(item.product)} className="text-sm font-semibold text-white">
                                  {item.product.name}
                                </Link>
                                <p className="mt-1 text-xs text-white/35">{item.badge}</p>
                              </div>
                              <p className="text-sm font-semibold text-white">{formatCurrency(item.product.price)}</p>
                            </div>
                            <p className="mt-2 text-sm leading-7 text-white/50">{item.reason}</p>
                            <button
                              type="button"
                              onClick={() => guardedAddToCart(item.product, 1)}
                              className="btn-ghost mt-3 !px-3 !py-2 text-xs"
                            >
                              Add recommendation
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
