import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { CheckoutAddress, StorefrontProduct } from '@/lib/storefront';

interface CartItem {
  productId: string;
  slug: string;
  name: string;
  image: string;
  price: number;
  unitLabel?: string;
  stock: number;
  quantity: number;
}

interface StoreContextValue {
  cart: CartItem[];
  cartCount: number;
  subtotal: number;
  checkoutAddress: CheckoutAddress;
  addToCart: (product: StorefrontProduct, quantity?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  setCheckoutAddress: React.Dispatch<React.SetStateAction<CheckoutAddress>>;
}

const DEFAULT_ADDRESS: CheckoutAddress = {
  line1: '',
  line2: '',
  city: '',
  state: '',
  pincode: '',
};

const STORAGE_KEY = 'fitusion.storefront.cart.v1';
const ADDRESS_KEY = 'fitusion.storefront.address.v1';

const StoreContext = createContext<StoreContextValue | null>(null);

function clampQuantity(quantity: number, stock: number) {
  return Math.max(1, Math.min(stock || 1, quantity));
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [checkoutAddress, setCheckoutAddress] = useState<CheckoutAddress>(DEFAULT_ADDRESS);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    try {
      const storedCart = window.localStorage.getItem(STORAGE_KEY);
      const storedAddress = window.localStorage.getItem(ADDRESS_KEY);

      if (storedCart) {
        setCart(JSON.parse(storedCart) as CartItem[]);
      }
      if (storedAddress) {
        setCheckoutAddress({ ...DEFAULT_ADDRESS, ...(JSON.parse(storedAddress) as CheckoutAddress) });
      }
    } catch {
      setCart([]);
      setCheckoutAddress(DEFAULT_ADDRESS);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    window.localStorage.setItem(ADDRESS_KEY, JSON.stringify(checkoutAddress));
  }, [checkoutAddress]);

  const value = useMemo<StoreContextValue>(() => {
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

    return {
      cart,
      cartCount,
      subtotal,
      checkoutAddress,
      addToCart: (product, quantity = 1) => {
        setCart((current) => {
          const existing = current.find((item) => item.productId === product._id);
          if (existing) {
            return current.map((item) =>
              item.productId === product._id
                ? { ...item, quantity: clampQuantity(item.quantity + quantity, item.stock) }
                : item,
            );
          }

          return [
            ...current,
            {
              productId: product._id,
              slug: product.slug,
              name: product.name,
              image: product.images[0] || '',
              price: product.price,
              unitLabel: product.unitLabel,
              stock: product.stock,
              quantity: clampQuantity(quantity, product.stock),
            },
          ];
        });
      },
      updateQuantity: (productId, quantity) => {
        setCart((current) =>
          current.map((item) =>
            item.productId === productId ? { ...item, quantity: clampQuantity(quantity, item.stock) } : item,
          ),
        );
      },
      removeFromCart: (productId) => {
        setCart((current) => current.filter((item) => item.productId !== productId));
      },
      clearCart: () => {
        setCart([]);
      },
      setCheckoutAddress,
    };
  }, [cart, checkoutAddress]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
}
