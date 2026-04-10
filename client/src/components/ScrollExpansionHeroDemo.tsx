"use client";

import { useState } from "react";

import ScrollExpandMedia from "@/components/ui/scroll-expansion-hero";

interface MediaAbout {
  overview: string;
  conclusion: string;
}

interface MediaContent {
  src: string;
  poster?: string;
  background: string;
  title: string;
  date: string;
  scrollToExpand: string;
  about: MediaAbout;
}

interface MediaContentCollection {
  [key: string]: MediaContent;
}

const sampleMediaContent: MediaContentCollection = {
  video: {
    src: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
    poster:
      "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=1200&q=80",
    background:
      "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=1920&q=80",
    title: "Immersive Video Experience",
    date: "Coaching in Motion",
    scrollToExpand: "Scroll to expand demo",
    about: {
      overview:
        "This demo uses a looping video and expands it into a near full-screen canvas as the section scrolls into focus.",
      conclusion:
        "The same component can support coaching intros, campaign moments, or media-first product storytelling without needing a separate page shell.",
    },
  },
  image: {
    src: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=1400&q=80",
    background:
      "https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=1920&q=80",
    title: "Dynamic Image Showcase",
    date: "FiTusion Community",
    scrollToExpand: "Scroll to expand demo",
    about: {
      overview:
        "This image-first mode keeps the same expansion rhythm while using a static hero visual instead of video.",
      conclusion:
        "That makes it a good fit for product launches, events, member spotlights, and premium editorial sections.",
    },
  },
};

function MediaContentCopy({ mediaType }: { mediaType: "video" | "image" }) {
  const currentMedia = sampleMediaContent[mediaType];

  return (
    <div className="mx-auto max-w-4xl rounded-[28px] border border-white/10 bg-black/35 p-6 text-center shadow-[0_28px_110px_rgba(0,0,0,0.32)] backdrop-blur-xl md:p-8">
      <h2 className="text-3xl font-bold text-white md:text-4xl">
        About This Component
      </h2>
      <p className="mt-5 text-base leading-8 text-white/70 md:text-lg">
        {currentMedia.about.overview}
      </p>
      <p className="mt-4 text-base leading-8 text-white/60 md:text-lg">
        {currentMedia.about.conclusion}
      </p>
    </div>
  );
}

export function VideoExpansionTextBlend() {
  const mediaType = "video";
  const currentMedia = sampleMediaContent[mediaType];

  return (
    <div className="min-h-screen bg-[#040608]">
      <ScrollExpandMedia
        mediaType={mediaType}
        mediaSrc={currentMedia.src}
        posterSrc={currentMedia.poster}
        bgImageSrc={currentMedia.background}
        title={currentMedia.title}
        date={currentMedia.date}
        scrollToExpand={currentMedia.scrollToExpand}
        textBlend
      >
        <MediaContentCopy mediaType={mediaType} />
      </ScrollExpandMedia>
    </div>
  );
}

export function ImageExpansionTextBlend() {
  const mediaType = "image";
  const currentMedia = sampleMediaContent[mediaType];

  return (
    <div className="min-h-screen bg-[#040608]">
      <ScrollExpandMedia
        mediaType={mediaType}
        mediaSrc={currentMedia.src}
        bgImageSrc={currentMedia.background}
        title={currentMedia.title}
        date={currentMedia.date}
        scrollToExpand={currentMedia.scrollToExpand}
        textBlend
      >
        <MediaContentCopy mediaType={mediaType} />
      </ScrollExpandMedia>
    </div>
  );
}

export function VideoExpansion() {
  const mediaType = "video";
  const currentMedia = sampleMediaContent[mediaType];

  return (
    <div className="min-h-screen bg-[#040608]">
      <ScrollExpandMedia
        mediaType={mediaType}
        mediaSrc={currentMedia.src}
        posterSrc={currentMedia.poster}
        bgImageSrc={currentMedia.background}
        title={currentMedia.title}
        date={currentMedia.date}
        scrollToExpand={currentMedia.scrollToExpand}
      >
        <MediaContentCopy mediaType={mediaType} />
      </ScrollExpandMedia>
    </div>
  );
}

export function ImageExpansion() {
  const mediaType = "image";
  const currentMedia = sampleMediaContent[mediaType];

  return (
    <div className="min-h-screen bg-[#040608]">
      <ScrollExpandMedia
        mediaType={mediaType}
        mediaSrc={currentMedia.src}
        bgImageSrc={currentMedia.background}
        title={currentMedia.title}
        date={currentMedia.date}
        scrollToExpand={currentMedia.scrollToExpand}
      >
        <MediaContentCopy mediaType={mediaType} />
      </ScrollExpandMedia>
    </div>
  );
}

export default function ScrollExpansionHeroDemo() {
  const [mediaType, setMediaType] = useState<"video" | "image">("video");
  const currentMedia = sampleMediaContent[mediaType];

  return (
    <div className="min-h-screen bg-[#040608]">
      <div className="fixed right-4 top-24 z-50 flex gap-2">
        <button
          type="button"
          onClick={() => setMediaType("video")}
          className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
            mediaType === "video"
              ? "bg-white text-black"
              : "border border-white/20 bg-black/40 text-white"
          }`}
        >
          Video
        </button>
        <button
          type="button"
          onClick={() => setMediaType("image")}
          className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
            mediaType === "image"
              ? "bg-white text-black"
              : "border border-white/20 bg-black/40 text-white"
          }`}
        >
          Image
        </button>
      </div>

      <ScrollExpandMedia
        mediaType={mediaType}
        mediaSrc={currentMedia.src}
        posterSrc={mediaType === "video" ? currentMedia.poster : undefined}
        bgImageSrc={currentMedia.background}
        title={currentMedia.title}
        date={currentMedia.date}
        scrollToExpand={currentMedia.scrollToExpand}
      >
        <MediaContentCopy mediaType={mediaType} />
      </ScrollExpandMedia>
    </div>
  );
}
