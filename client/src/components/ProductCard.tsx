import React from 'react';
import { Link } from 'wouter';
import { ArrowRight, ShoppingCart, Star } from 'lucide-react';
import type { StorefrontProduct } from '@/lib/storefront';
import {
  buildProductHref,
  calculateDiscountPercent,
  formatCurrency,
  getCollectionLabel,
  getProductPrimaryImage,
} from '@/lib/storefront';

interface ProductCardProps {
  product: StorefrontProduct;
  onAddToCart?: (product: StorefrontProduct) => void;
  actionLabel?: string;
}

export function ProductCard({ product, onAddToCart, actionLabel = 'Add to cart' }: ProductCardProps) {
  const image = getProductPrimaryImage(product);
  const discount = calculateDiscountPercent(product);

  return (
    <article className="group overflow-hidden rounded-[28px] border border-white/8 bg-white/[0.035] shadow-[0_30px_100px_rgba(0,0,0,0.24)] transition duration-300 hover:-translate-y-1 hover:border-[#CCFF00]/25">
      <Link href={buildProductHref(product)} className="block">
        <div className="relative aspect-[1.04] overflow-hidden bg-[#0e1b1c]">
          <img
            src={image}
            alt={product.name}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#081012]/85 via-transparent to-transparent" />
          <div className="absolute left-4 top-4 flex items-center gap-2">
            <span className="pill pill-lime">{getCollectionLabel(product.category)}</span>
            {discount > 0 && <span className="pill bg-black/55 text-white">Save {discount}%</span>}
          </div>
        </div>
      </Link>

      <div className="space-y-4 p-5">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-white/35">{product.brand || 'FiTusion Select'}</p>
          <Link href={buildProductHref(product)} className="mt-2 block text-xl font-bold text-white font-[Space_Grotesk]">
            {product.name}
          </Link>
          <p className="mt-2 text-sm leading-6 text-white/50">{product.shortDescription}</p>
        </div>

        <div className="flex items-center gap-3 text-sm text-white/55">
          <div className="flex items-center gap-1 text-amber-300">
            <Star className="h-4 w-4 fill-current" />
            <span className="font-semibold">{product.rating.toFixed(1)}</span>
          </div>
          <span>{product.reviewCount} reviews</span>
          {product.unitLabel && <span>{product.unitLabel}</span>}
        </div>

        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-2xl font-bold text-white font-[Space_Grotesk]">{formatCurrency(product.price)}</p>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <p className="text-sm text-white/30 line-through">{formatCurrency(product.compareAtPrice)}</p>
            )}
          </div>
          <div className="text-right text-xs text-white/40">
            <p>{Math.max(product.stock, 0)} in stock</p>
            {product.origin && <p>{product.origin}</p>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onAddToCart?.(product)}
            className="btn-primary !px-4 !py-3 text-sm"
            disabled={product.stock <= 0}
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingCart className="h-4 w-4" />
              {product.stock <= 0 ? 'Sold out' : actionLabel}
            </span>
          </button>
          <Link
            href={buildProductHref(product)}
            className="btn-ghost inline-flex items-center justify-center gap-2 !px-4 !py-3 text-sm"
          >
            Details
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
