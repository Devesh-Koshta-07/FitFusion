import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { CheckCircle2, MapPinned, Minus, Plus, Search, ShoppingCart, Trash2 } from 'lucide-react';
import api from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useStore } from '@/contexts/StoreContext';
import { GradientMesh } from '../components/GradientMesh';
import { LeafletAddressPicker } from '../components/LeafletAddressPicker';
import { ProductCard } from '../components/ProductCard';
import { SiteFooter } from '../components/SiteFooter';
import { SiteHeader } from '../components/SiteHeader';
import { useGuardedCart } from '@/hooks/useGuardedCart';
import {
  SHOP_COLLECTIONS,
  formatCurrency,
  getProductPrimaryImage,
  type StorefrontProduct,
} from '@/lib/storefront';

function readSearchParams() {
  if (typeof window === 'undefined') {
    return { category: '', search: '' };
  }

  const params = new URLSearchParams(window.location.search);
  return {
    category: params.get('category') || '',
    search: params.get('search') || '',
  };
}

function getErrorMessage(error: unknown, fallback: string) {
  if (typeof error === 'object' && error !== null) {
    const axiosError = error as { message?: string; response?: { data?: { error?: { message?: string } } } };
    return axiosError.response?.data?.error?.message || axiosError.message || fallback;
  }
  return fallback;
}

export default function Store() {
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();
  const { cart, subtotal, addToCart, updateQuantity, removeFromCart, clearCart, checkoutAddress, setCheckoutAddress } =
    useStore();
  const guardedAddToCart = useGuardedCart(addToCart);
  const [products, setProducts] = useState<StorefrontProduct[]>([]);
  const [totalResults, setTotalResults] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [filters, setFilters] = useState(readSearchParams);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const params = new URLSearchParams();
    if (filters.category) params.set('category', filters.category);
    if (filters.search) params.set('search', filters.search);
    const nextUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}`;
    window.history.replaceState({}, '', nextUrl);
  }, [filters]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError('');

    void api
      .get<{ products: StorefrontProduct[]; total?: number }>('/shop/products', {
        params: {
          category: filters.category || undefined,
          search: filters.search || undefined,
          limit: 40,
        },
      })
      .then((response) => {
        if (mounted) {
          setProducts(response.data.products || []);
          setTotalResults(response.data.total || response.data.products?.length || 0);
        }
      })
      .catch((loadError) => {
        if (mounted) {
          setError(getErrorMessage(loadError, 'Could not load the storefront.'));
          setTotalResults(0);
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
  }, [filters.category, filters.search]);

  const estimatedTotal = useMemo(() => subtotal, [subtotal]);

  const handleCheckout = async () => {
    setError('');
    setNotice('');

    if (cart.length === 0) {
      setError('Add at least one product to the cart before placing an order.');
      return;
    }

    if (!checkoutAddress.line1 || !checkoutAddress.city || !checkoutAddress.state || !checkoutAddress.pincode) {
      setError('Fill in the delivery address before placing the order.');
      return;
    }

    if (!isAuthenticated) {
      setLocation(`/login?redirect=${encodeURIComponent('/store')}`);
      return;
    }

    setIsSubmitting(true);
    try {
      await api.post('/shop/orders', {
        items: cart.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
        shippingAddress: checkoutAddress,
        paymentId: `order_${Date.now()}`,
      });

      clearCart();
      setNotice('Order placed successfully. You can track it from your dashboard orders page.');
      setLocation('/dashboard/orders');
    } catch (checkoutError) {
      setError(getErrorMessage(checkoutError, 'Checkout failed.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#071113]">
      <GradientMesh variant="subtle" />
      <div className="noise-overlay" />
      <SiteHeader />

      <main className="container relative z-10 pb-16 pt-28">
        <section className="grid gap-6 rounded-[34px] border border-white/8 bg-white/[0.035] p-7 shadow-[0_30px_100px_rgba(0,0,0,0.24)] lg:grid-cols-[1fr_320px]">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-[#CCFF00]/75">Storefront</p>
            <h1 className="mt-3 text-4xl font-bold text-white font-[Space_Grotesk]">A proper grocery shopping flow</h1>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-white/50">
              Browse categories, add products to cart, pin a delivery location on the map, and place orders from a
              dedicated store page instead of mixing shopping into the dashboard.
            </p>
          </div>
          <div className="rounded-[28px] border border-white/8 bg-[#0b1416] p-5">
            <p className="text-xs uppercase tracking-[0.24em] text-white/35">Need a quick start?</p>
            <div className="mt-4 space-y-3">
              {SHOP_COLLECTIONS.map((collection) => (
                <button
                  key={collection.category}
                  type="button"
                  onClick={() => setFilters((current) => ({ ...current, category: collection.category }))}
                  className="block w-full rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-3 text-left text-sm text-white/65 transition hover:text-white"
                >
                  {collection.title}
                </button>
              ))}
            </div>
          </div>
        </section>

        {error && <div className="mt-6 rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</div>}
        {notice && (
          <div className="mt-6 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
            {notice}
          </div>
        )}

        <section className="mt-8 grid gap-8 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div>
            <div className="mb-6 flex flex-col gap-4 rounded-[28px] border border-white/8 bg-white/[0.035] p-5 md:flex-row md:items-center md:justify-between">
              <div className="flex-1">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
                  <input
                    value={filters.search}
                    onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))}
                    placeholder="Search avocados, yogurt, oats..."
                    className="glass-input w-full py-3 pl-11 pr-4 text-sm text-white placeholder-white/25"
                  />
                </div>
                {filters.search.trim() && !loading && (
                  <p className="mt-2 text-xs uppercase tracking-[0.18em] text-white/35">
                    {totalResults} results ranked by hybrid search across names, tags, descriptions, and popularity.
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setFilters((current) => ({ ...current, category: '' }))}
                  className={`rounded-full px-4 py-2 text-sm ${!filters.category ? 'bg-[#CCFF00] text-black' : 'bg-white/[0.04] text-white/60'}`}
                >
                  All
                </button>
                {SHOP_COLLECTIONS.map((collection) => (
                  <button
                    key={collection.category}
                    type="button"
                    onClick={() => setFilters((current) => ({ ...current, category: collection.category }))}
                    className={`rounded-full px-4 py-2 text-sm ${
                      filters.category === collection.category ? 'bg-[#CCFF00] text-black' : 'bg-white/[0.04] text-white/60'
                    }`}
                  >
                    {collection.title}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              {loading
                ? Array.from({ length: 6 }).map((_, index) => (
                    <div key={index} className="h-[430px] animate-pulse rounded-[28px] border border-white/8 bg-white/[0.03]" />
                  ))
                : products.map((product) => (
                    <ProductCard key={product._id} product={product} onAddToCart={(item) => guardedAddToCart(item, 1)} />
                  ))}
            </div>

            {!loading && products.length === 0 && (
              <div className="rounded-[28px] border border-white/8 bg-white/[0.035] p-10 text-center text-white/45">
                No products matched those filters.
              </div>
            )}
          </div>

          <aside className="space-y-6 xl:sticky xl:top-28 xl:h-fit">
            <div className="rounded-[30px] border border-white/8 bg-white/[0.035] p-6 shadow-[0_30px_100px_rgba(0,0,0,0.24)]">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/[0.05] text-[#CCFF00]">
                    <ShoppingCart className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white font-[Space_Grotesk]">Your Cart</p>
                    <p className="text-xs text-white/35">{cart.length} product lines</p>
                  </div>
                </div>
                {cart.length > 0 && (
                  <button type="button" onClick={clearCart} className="text-xs uppercase tracking-[0.22em] text-white/35">
                    Clear
                  </button>
                )}
              </div>

              <div className="mt-5 space-y-3">
                {cart.length === 0 ? (
                  <p className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-5 text-sm leading-7 text-white/45">
                    Add a few products and the cart will start feeling like a real checkout flow.
                  </p>
                ) : (
                  cart.map((item) => (
                    <div key={item.productId} className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
                      <div className="flex gap-3">
                        <img
                          src={item.image || getProductPrimaryImage({ images: [], name: item.name })}
                          alt={item.name}
                          className="h-18 w-18 rounded-2xl object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <Link href={`/store/product/${item.slug}`} className="text-sm font-semibold text-white">
                                {item.name}
                              </Link>
                              <p className="mt-1 text-xs text-white/35">{item.unitLabel || 'Single pack'}</p>
                            </div>
                            <button type="button" onClick={() => removeFromCart(item.productId)} className="text-white/35 transition hover:text-white">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                          <div className="mt-3 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2 rounded-full border border-white/8 bg-white/[0.03] px-2 py-1">
                              <button type="button" onClick={() => updateQuantity(item.productId, item.quantity - 1)} className="text-white/55">
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="min-w-5 text-center text-sm text-white">{item.quantity}</span>
                              <button type="button" onClick={() => updateQuantity(item.productId, item.quantity + 1)} className="text-white/55">
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <p className="text-sm font-semibold text-white">{formatCurrency(item.price * item.quantity)}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="mt-5 rounded-2xl border border-white/8 bg-[#0b1416] p-4">
                <div className="flex items-center justify-between text-sm text-white/55">
                  <span>Subtotal</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                <div className="mt-2 flex items-center justify-between text-sm text-white/55">
                  <span>Delivery</span>
                  <span>Included</span>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-white/8 pt-4 text-lg font-semibold text-white">
                  <span>Total</span>
                  <span>{formatCurrency(estimatedTotal)}</span>
                </div>
              </div>
            </div>

            <div className="rounded-[30px] border border-white/8 bg-white/[0.035] p-6 shadow-[0_30px_100px_rgba(0,0,0,0.24)]">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/[0.05] text-sky-300">
                  <MapPinned className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white font-[Space_Grotesk]">Delivery Address</p>
                  <p className="text-xs text-white/35">Use Leaflet to pin the location for the order.</p>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                <input
                  value={checkoutAddress.line1}
                  onChange={(event) => setCheckoutAddress((current) => ({ ...current, line1: event.target.value }))}
                  placeholder="Address line 1"
                  className="glass-input w-full px-4 py-3 text-sm text-white placeholder-white/25"
                />
                <input
                  value={checkoutAddress.line2 || ''}
                  onChange={(event) => setCheckoutAddress((current) => ({ ...current, line2: event.target.value }))}
                  placeholder="Apartment, suite, landmark"
                  className="glass-input w-full px-4 py-3 text-sm text-white placeholder-white/25"
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    value={checkoutAddress.city}
                    onChange={(event) => setCheckoutAddress((current) => ({ ...current, city: event.target.value }))}
                    placeholder="City"
                    className="glass-input w-full px-4 py-3 text-sm text-white placeholder-white/25"
                  />
                  <input
                    value={checkoutAddress.state}
                    onChange={(event) => setCheckoutAddress((current) => ({ ...current, state: event.target.value }))}
                    placeholder="State"
                    className="glass-input w-full px-4 py-3 text-sm text-white placeholder-white/25"
                  />
                </div>
                <input
                  value={checkoutAddress.pincode}
                  onChange={(event) => setCheckoutAddress((current) => ({ ...current, pincode: event.target.value }))}
                  placeholder="Pincode"
                  className="glass-input w-full px-4 py-3 text-sm text-white placeholder-white/25"
                />
              </div>

              <div className="mt-5">
                <LeafletAddressPicker
                  value={{ lat: checkoutAddress.lat, lng: checkoutAddress.lng }}
                  onChange={(coords) => setCheckoutAddress((current) => ({ ...current, ...coords }))}
                />
              </div>

              {typeof checkoutAddress.lat === 'number' && typeof checkoutAddress.lng === 'number' && (
                <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-4 py-2 text-xs uppercase tracking-[0.2em] text-emerald-200">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Pin saved for delivery
                </div>
              )}

              <button
                type="button"
                onClick={handleCheckout}
                disabled={isSubmitting}
                className="btn-primary mt-6 w-full disabled:opacity-60"
              >
                {isSubmitting ? 'Placing order...' : `Place order for ${formatCurrency(estimatedTotal)}`}
              </button>
            </div>
          </aside>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
