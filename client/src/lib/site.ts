export const SITE_NAME = "FiTusion";
export const SITE_TAGLINE =
  "AI gym management, premium storefront, and member experience";
export const DEFAULT_DESCRIPTION =
  "FiTusion combines AI fitness coaching, a premium wellness storefront, attendance tracking, and a polished member dashboard in one fitness platform.";
export const DEFAULT_KEYWORDS =
  "FiTusion, AI gym management, fitness storefront, wellness ecommerce, gym membership app, workout planner, nutrition planner";
export const DEFAULT_OG_IMAGE = "/images/gym-hero-bg.png";
export const THEME_COLOR = "#071113";

export function getSiteUrl() {
  const configured = import.meta.env.VITE_SITE_URL?.trim().replace(/\/$/, "");

  if (configured) {
    return configured;
  }

  if (typeof window !== "undefined") {
    return window.location.origin;
  }

  return "http://localhost:3001";
}

export function buildAbsoluteUrl(path = "/") {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${getSiteUrl()}${normalizedPath}`;
}

export function buildPageTitle(title?: string) {
  if (!title) {
    return `${SITE_NAME} | ${SITE_TAGLINE}`;
  }

  return title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
}
