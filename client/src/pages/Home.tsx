import React, { useEffect, useState } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { ArrowRight, ShoppingCart, Star } from "lucide-react";
import api from "@/lib/api";
import { useStore } from "@/contexts/StoreContext";
import { HeroSection } from "../components/HeroSection";
import { FeaturesSection } from "../components/FeaturesSection";
import { HomeMotionShowcase } from "../components/HomeMotionShowcase";
import { TrainingSection } from "../components/TrainingSection";
import { TestimonialsSection } from "../components/TestimonialsSection";
import { PricingSection } from "../components/PricingSection";
import { CTASection } from "../components/CTASection";
import { Footer } from "../components/Footer";
import { GlassmorphicCard } from "../components/GlassmorphicCard";
import { SiteHeader } from "../components/SiteHeader";
import { useGuardedCart } from "@/hooks/useGuardedCart";
import {
  buildProductHref,
  formatCurrency,
  getCollectionLabel,
  getProductPrimaryImage,
  type StorefrontProduct,
} from "@/lib/storefront";

function LiveProductsSection() {
  const { addToCart } = useStore();
  const guardedAddToCart = useGuardedCart(addToCart);
  const [products, setProducts] = useState<StorefrontProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    void api
      .get<{ products: StorefrontProduct[] }>("/shop/products", {
        params: { limit: 8 },
      })
      .then(response => {
        if (mounted) {
          setProducts(response.data.products || []);
        }
      })
      .catch(() => {
        if (mounted) {
          setProducts([]);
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
  }, []);

  return (
    <section className="relative overflow-hidden py-24 lg:py-32">
      <div className="pointer-events-none absolute left-0 bottom-0 h-[22rem] w-[22rem] rounded-full bg-cyan-500/[0.02] blur-[80px]" />
      <div className="pointer-events-none absolute right-0 top-1/3 h-[28rem] w-[28rem] rounded-full bg-[#CCFF00]/[0.02] blur-[110px]" />

      <div className="container relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 36 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-120px" }}
          transition={{ duration: 0.7 }}
          className="mb-14 lg:mb-18"
        >
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <span className="pill pill-lime mb-4 inline-block">
                Live Shop
              </span>
              <h2 className="section-heading mb-4">
                <span className="text-white">Live Products from</span>
                <br />
                <span className="gradient-text">Your Shop.</span>
              </h2>
              <p className="section-subheading max-w-2xl">
                The home page keeps the original premium look, while real
                products published by admin now surface here automatically.
              </p>
            </div>

            <Link
              href="/store"
              className="btn-ghost inline-flex w-fit items-center justify-center gap-2 text-sm"
            >
              Visit Full Store
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
          {loading
            ? Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="glass-card h-[440px] animate-pulse"
                />
              ))
            : products.slice(0, 8).map((product, index) => (
                <motion.div
                  key={product._id}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-80px" }}
                  transition={{ duration: 0.5, delay: index * 0.08 }}
                >
                  <GlassmorphicCard
                    variant="subtle"
                    hover
                    className="flex h-full flex-col overflow-hidden"
                  >
                    <Link href={buildProductHref(product)} className="block">
                      <div className="relative mb-5 overflow-hidden rounded-2xl border border-white/[0.06] bg-white/[0.03]">
                        <img
                          src={getProductPrimaryImage(product)}
                          alt={product.name}
                          className="h-48 w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                        />
                        <div className="absolute left-3 top-3 flex items-center gap-2">
                          <span className="pill pill-lime">
                            {getCollectionLabel(product.category)}
                          </span>
                        </div>
                      </div>
                    </Link>

                    <div className="flex flex-grow flex-col">
                      <p className="mb-2 text-[11px] uppercase tracking-[0.24em] text-white/25">
                        {product.brand || "FiTusion Select"}
                      </p>
                      <Link
                        href={buildProductHref(product)}
                        className="mb-2 text-lg font-bold text-white font-[Space_Grotesk]"
                      >
                        {product.name}
                      </Link>
                      <p className="mb-4 flex-grow text-sm leading-relaxed text-white/40">
                        {product.shortDescription}
                      </p>

                      <div className="mb-4 flex items-center gap-3 text-xs text-white/35">
                        <span className="inline-flex items-center gap-1 text-[#CCFF00]">
                          <Star className="h-3.5 w-3.5 fill-[#CCFF00] text-[#CCFF00]" />
                          {product.rating.toFixed(1)}
                        </span>
                        <span>{product.reviewCount} reviews</span>
                        <span>{product.stock} in stock</span>
                      </div>

                      <div className="mb-5 flex items-end justify-between gap-4">
                        <div>
                          <p className="text-2xl font-bold text-white font-[Space_Grotesk]">
                            {formatCurrency(product.price)}
                          </p>
                          {product.unitLabel && (
                            <p className="mt-1 text-xs text-white/30">
                              {product.unitLabel}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => guardedAddToCart(product)}
                          className="btn-primary inline-flex items-center justify-center gap-2 !px-3 !py-3 text-sm"
                          disabled={product.stock <= 0}
                        >
                          <ShoppingCart className="h-4 w-4" />
                          {product.stock <= 0 ? "Sold out" : "Add to cart"}
                        </button>
                        <Link
                          href={buildProductHref(product)}
                          className="btn-ghost inline-flex items-center justify-center gap-2 !px-3 !py-3 text-sm"
                        >
                          Details
                        </Link>
                      </div>
                    </div>
                  </GlassmorphicCard>
                </motion.div>
              ))}
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <div className="noise-overlay" />
      <SiteHeader />
      <HeroSection />
      <HomeMotionShowcase />
      <FeaturesSection />
      <TrainingSection />
      <LiveProductsSection />
      <TestimonialsSection />
      <PricingSection />
      <CTASection />
      <Footer />
    </div>
  );
}
