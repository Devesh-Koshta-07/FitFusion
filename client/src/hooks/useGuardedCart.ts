import { useCallback } from 'react';
import { useLocation } from 'wouter';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import type { StorefrontProduct } from '@/lib/storefront';

type AddToCartHandler = (product: StorefrontProduct, quantity?: number) => void;

export function useGuardedCart(addToCart: AddToCartHandler) {
  const [location, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();

  return useCallback(
    (product: StorefrontProduct, quantity = 1) => {
      if (!isAuthenticated) {
        toast.error('Log in first to add items to your cart and continue checkout.', {
          action: {
            label: 'Sign in',
            onClick: () => setLocation(`/login?redirect=${encodeURIComponent(location)}`),
          },
        });
        return false;
      }

      addToCart(product, quantity);
      toast.success(`${product.name} added to your cart.`);
      return true;
    },
    [addToCart, isAuthenticated, location, setLocation],
  );
}
