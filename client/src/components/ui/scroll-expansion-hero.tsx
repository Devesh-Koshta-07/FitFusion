"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  motion,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from "framer-motion";

import { cn } from "@/lib/utils";

export interface ScrollExpandMediaProps {
  mediaType?: "video" | "image";
  mediaSrc: string;
  posterSrc?: string;
  bgImageSrc: string;
  title?: string;
  date?: string;
  scrollToExpand?: string;
  textBlend?: boolean;
  className?: string;
  contentClassName?: string;
  children?: ReactNode;
}

function getYouTubeEmbedSrc(source: string) {
  try {
    const url = new URL(source);
    const videoId = url.hostname.includes("youtu.be")
      ? url.pathname.replace("/", "")
      : url.pathname.includes("/embed/")
        ? url.pathname.split("/embed/")[1]?.split("/")[0]
        : url.searchParams.get("v");

    if (!videoId) {
      return null;
    }

    return `https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&loop=1&controls=0&rel=0&modestbranding=1&playlist=${videoId}`;
  } catch {
    return null;
  }
}

export default function ScrollExpandMedia({
  mediaType = "video",
  mediaSrc,
  posterSrc,
  bgImageSrc,
  title,
  date,
  scrollToExpand = "Scroll to expand",
  textBlend = false,
  className,
  contentClassName,
  children,
}: ScrollExpandMediaProps) {
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [viewportSize, setViewportSize] = useState({
    width: 1440,
    height: 900,
  });
  const [showContent, setShowContent] = useState(false);
  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ["start start", "end end"],
  });

  useEffect(() => {
    const updateViewport = () => {
      setIsMobile(window.innerWidth < 768);
      setViewportSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };

    updateViewport();
    window.addEventListener("resize", updateViewport);

    return () => window.removeEventListener("resize", updateViewport);
  }, []);

  useMotionValueEvent(scrollYProgress, "change", value => {
    setShowContent(value >= 0.985);
  });

  const finalMediaWidth = isMobile
    ? Math.max(viewportSize.width - 24, 360)
    : Math.max(viewportSize.width - 64, 1320);
  const finalMediaHeight = isMobile
    ? Math.max(viewportSize.height - 150, 520)
    : Math.max(viewportSize.height - 132, 760);

  const mediaWidth = useTransform(
    scrollYProgress,
    [0.16, 0.97],
    [isMobile ? 304 : 360, finalMediaWidth]
  );
  const mediaHeight = useTransform(
    scrollYProgress,
    [0.16, 0.97],
    [isMobile ? 390 : 430, finalMediaHeight]
  );
  const mediaRevealOpacity = useTransform(
    scrollYProgress,
    [0, 0.18, 0.32, 1],
    [0, 0, 1, 1]
  );
  const mediaRevealY = useTransform(
    scrollYProgress,
    [0, 0.22, 0.38],
    [80, 80, 0]
  );
  const backgroundOpacity = useTransform(
    scrollYProgress,
    [0, 0.18, 0.34, 0.97, 1],
    [0, 0, 1, 1, 0.72]
  );
  const mediaOverlayOpacity = useTransform(
    scrollYProgress,
    [0.16, 0.97],
    [0.56, 0.08]
  );
  const mediaRadius = useTransform(
    scrollYProgress,
    [0.16, 0.97],
    [28, isMobile ? 18 : 10]
  );
  const textOffset = useTransform(
    scrollYProgress,
    [0.16, 0.94],
    [0, isMobile ? 54 : 112]
  );
  const negativeTextOffset = useTransform(textOffset, value => -value);
  const contentOpacity = useTransform(scrollYProgress, [0.985, 1], [0, 1]);
  const contentTranslateY = useTransform(
    scrollYProgress,
    [0.985, 1],
    [48, 0]
  );
  const scrollHintOpacity = useTransform(
    scrollYProgress,
    [0.16, 0.48, 0.8],
    [1, 1, 0]
  );

  const words = title?.split(" ") ?? [];
  const middleIndex = Math.ceil(words.length / 2);
  const firstLine = words.slice(0, middleIndex).join(" ");
  const secondLine = words.slice(middleIndex).join(" ");
  const embedSrc = mediaType === "video" ? getYouTubeEmbedSrc(mediaSrc) : null;

  return (
    <div ref={sectionRef} className={cn("relative", className)}>
      <div
        ref={trackRef}
        className="relative h-[190vh] md:h-[220vh] lg:h-[245vh]"
      >
        <div className="sticky top-[72px] h-[calc(100dvh-72px)] overflow-hidden">
          <motion.div
            className="absolute inset-0 z-0"
            style={{ opacity: backgroundOpacity }}
          >
            <img
              src={bgImageSrc}
              alt=""
              aria-hidden="true"
              className="h-full w-full object-cover object-center"
              loading="eager"
              decoding="async"
            />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,7,11,0.24)_0%,rgba(5,7,11,0.5)_52%,rgba(5,7,11,0.82)_100%)]" />
          </motion.div>

          <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_20%,rgba(110,211,255,0.16),transparent_26%),radial-gradient(circle_at_82%_18%,rgba(204,255,0,0.14),transparent_22%),radial-gradient(circle_at_50%_78%,rgba(255,208,184,0.12),transparent_24%)]" />

          <section className="relative z-10 h-full">
            <div className="container flex h-full flex-col py-6 md:py-8">
              <div className="relative flex h-full w-full flex-1 items-center justify-center">
                <motion.div
                  className="absolute left-1/2 top-1/2 z-0 max-w-none overflow-hidden border border-white/10 bg-black/30 shadow-[0_32px_120px_rgba(0,0,0,0.45)] backdrop-blur-sm"
                  style={{
                    width: mediaWidth,
                    height: mediaHeight,
                    x: "-50%",
                    y: "-50%",
                    opacity: mediaRevealOpacity,
                    translateY: mediaRevealY,
                    borderRadius: mediaRadius,
                  }}
                >
                  {mediaType === "video" ? (
                    embedSrc ? (
                      <div className="relative h-full w-full overflow-hidden">
                        <iframe
                          src={embedSrc}
                          title={title ?? "Embedded video"}
                          className="h-full w-full rounded-[inherit]"
                          frameBorder="0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                        <motion.div
                          className="absolute inset-0 rounded-[inherit] bg-black"
                          style={{ opacity: mediaOverlayOpacity }}
                        />
                      </div>
                    ) : (
                      <div className="relative h-full w-full overflow-hidden">
                        <video
                          src={mediaSrc}
                          poster={posterSrc}
                          autoPlay
                          muted
                          loop
                          playsInline
                          preload="auto"
                          className="h-full w-full rounded-[inherit] object-cover"
                        />
                        <motion.div
                          className="absolute inset-0 rounded-[inherit] bg-black"
                          style={{ opacity: mediaOverlayOpacity }}
                        />
                      </div>
                    )
                  ) : (
                    <div className="relative h-full w-full overflow-hidden">
                      <img
                        src={mediaSrc}
                        alt={title ?? "Expanded media"}
                        className="h-full w-full rounded-[inherit] object-cover"
                        loading="lazy"
                        decoding="async"
                      />
                      <motion.div
                        className="absolute inset-0 rounded-[inherit] bg-black"
                        style={{ opacity: mediaOverlayOpacity }}
                      />
                    </div>
                  )}

                  <div className="pointer-events-none absolute inset-x-4 bottom-4 flex flex-col items-center gap-2 text-center md:inset-x-6">
                    {date ? (
                      <motion.p
                        className="text-sm font-medium uppercase tracking-[0.26em] text-cyan-100/85 md:text-base"
                        style={{ x: negativeTextOffset }}
                      >
                        {date}
                      </motion.p>
                    ) : null}
                    <motion.p
                      className="text-xs font-medium uppercase tracking-[0.32em] text-white/70 md:text-sm"
                      style={{
                        opacity: scrollHintOpacity,
                        x: textOffset,
                      }}
                    >
                      {scrollToExpand}
                    </motion.p>
                  </div>
                </motion.div>

                <div
                  className={cn(
                    "relative z-10 flex max-w-5xl flex-col items-center gap-3 px-3 text-center sm:px-6",
                    textBlend ? "mix-blend-screen" : "mix-blend-normal"
                  )}
                >
                  {firstLine ? (
                    <motion.h2
                      className="text-balance text-4xl font-bold leading-[0.9] tracking-[-0.05em] text-white md:text-6xl lg:text-7xl"
                      style={{ x: negativeTextOffset }}
                    >
                      {firstLine}
                    </motion.h2>
                  ) : null}
                  {secondLine ? (
                    <motion.h2
                      className="text-balance text-4xl font-bold leading-[0.9] tracking-[-0.05em] text-white md:text-6xl lg:text-7xl"
                      style={{ x: textOffset }}
                    >
                      {secondLine}
                    </motion.h2>
                  ) : null}
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {children ? (
        <motion.section
          className={cn(
            "relative z-10 mx-auto w-full max-w-6xl px-1 pb-12 md:px-3 md:pb-20",
            !showContent && "pointer-events-none",
            contentClassName
          )}
          style={{
            opacity: contentOpacity,
            y: contentTranslateY,
          }}
          aria-hidden={!showContent}
        >
          {children}
        </motion.section>
      ) : null}
    </div>
  );
}
