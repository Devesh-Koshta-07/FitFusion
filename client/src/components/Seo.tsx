import { useEffect } from "react";
import {
  DEFAULT_DESCRIPTION,
  DEFAULT_KEYWORDS,
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  buildAbsoluteUrl,
  buildPageTitle,
} from "@/lib/site";

interface SeoProps {
  title?: string;
  description?: string;
  path?: string;
  image?: string;
  keywords?: string;
  type?: "website" | "article" | "product";
  noIndex?: boolean;
  structuredData?: Record<string, unknown> | Array<Record<string, unknown>>;
}

function upsertMeta(
  selector: string,
  attributes: Record<string, string>,
  content: string
) {
  let element = document.head.querySelector(selector) as HTMLMetaElement | null;

  if (!element) {
    element = document.createElement("meta");
    Object.entries(attributes).forEach(([key, value]) =>
      element?.setAttribute(key, value)
    );
    document.head.appendChild(element);
  }

  element.setAttribute("content", content);
}

function upsertLink(rel: string, href: string) {
  let element = document.head.querySelector(
    `link[rel="${rel}"]`
  ) as HTMLLinkElement | null;

  if (!element) {
    element = document.createElement("link");
    element.setAttribute("rel", rel);
    document.head.appendChild(element);
  }

  element.setAttribute("href", href);
}

function upsertStructuredData(
  value: SeoProps["structuredData"] | undefined
) {
  const selector = 'script[data-fitusion-structured-data="true"]';
  const existing = document.head.querySelector(selector);

  if (!value) {
    existing?.remove();
    return;
  }

  const payload = Array.isArray(value) ? value : [value];
  const script =
    existing instanceof HTMLScriptElement
      ? existing
      : document.createElement("script");

  script.type = "application/ld+json";
  script.setAttribute("data-fitusion-structured-data", "true");
  script.textContent = JSON.stringify(payload);

  if (!existing) {
    document.head.appendChild(script);
  }
}

export default function Seo({
  title,
  description = DEFAULT_DESCRIPTION,
  path,
  image = DEFAULT_OG_IMAGE,
  keywords = DEFAULT_KEYWORDS,
  type = "website",
  noIndex = false,
  structuredData,
}: SeoProps) {
  useEffect(() => {
    const resolvedTitle = buildPageTitle(title);
    const resolvedPath =
      path || `${window.location.pathname}${window.location.search}`;
    const canonicalUrl = buildAbsoluteUrl(resolvedPath);
    const imageUrl = buildAbsoluteUrl(image);
    const robots = noIndex ? "noindex, nofollow" : "index, follow";

    document.title = resolvedTitle;

    upsertMeta('meta[name="description"]', { name: "description" }, description);
    upsertMeta('meta[name="keywords"]', { name: "keywords" }, keywords);
    upsertMeta('meta[name="robots"]', { name: "robots" }, robots);
    upsertMeta('meta[property="og:type"]', { property: "og:type" }, type);
    upsertMeta('meta[property="og:title"]', { property: "og:title" }, resolvedTitle);
    upsertMeta(
      'meta[property="og:description"]',
      { property: "og:description" },
      description
    );
    upsertMeta('meta[property="og:url"]', { property: "og:url" }, canonicalUrl);
    upsertMeta(
      'meta[property="og:image"]',
      { property: "og:image" },
      imageUrl
    );
    upsertMeta(
      'meta[name="twitter:card"]',
      { name: "twitter:card" },
      "summary_large_image"
    );
    upsertMeta(
      'meta[name="twitter:title"]',
      { name: "twitter:title" },
      resolvedTitle
    );
    upsertMeta(
      'meta[name="twitter:description"]',
      { name: "twitter:description" },
      description
    );
    upsertMeta(
      'meta[name="twitter:image"]',
      { name: "twitter:image" },
      imageUrl
    );
    upsertLink("canonical", canonicalUrl);
    upsertStructuredData(structuredData);
  }, [description, image, keywords, noIndex, path, structuredData, title, type]);

  return null;
}

export { SITE_NAME };
