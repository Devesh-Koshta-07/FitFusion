'use client';

import { useEffect, useState } from 'react';
import ScrollExpandMedia from '@/components/ui/scroll-expansion-hero';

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
    src: 'https://www.w3schools.com/html/mov_bbb.mp4',
    poster:
      'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=1400&auto=format&fit=crop',
    background:
      'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=1920&auto=format&fit=crop',
    title: 'Scroll-Driven Motion Storytelling',
    date: 'Performance Studio',
    scrollToExpand: 'Scroll to expand',
    about: {
      overview:
        'This version uses a video frame that opens gradually as you scroll, giving the page a controlled cinematic reveal instead of a static hero.',
      conclusion:
        'Because the component manages the reveal itself, it works best at the top of a route where the user can focus on the interaction before moving deeper into the page.',
    },
  },
  image: {
    src: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?q=80&w=1280&auto=format&fit=crop',
    background:
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb?q=80&w=1920&auto=format&fit=crop',
    title: 'Immersive Fitness Campaign',
    date: 'Premium Editorial',
    scrollToExpand: 'Scroll to expand',
    about: {
      overview:
        'The image mode keeps the same expansion choreography while swapping video for a high-resolution still, which makes it useful for campaigns, launches, and branded storytelling.',
      conclusion:
        'In this app, it is mounted as a showcase experience so the interaction can live alongside the existing storefront without taking over the main commerce landing page.',
    },
  },
};

const MediaContentBlock = ({ mediaType }: { mediaType: 'video' | 'image' }) => {
  const currentMedia = sampleMediaContent[mediaType];

  return (
    <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-[1.25fr_0.75fr]">
      <div>
        <p className="pill pill-lime mb-4 inline-flex">Integrated Demo</p>
        <h2 className="mb-6 text-3xl font-bold text-white md:text-5xl">About this showcase</h2>
        <p className="mb-6 text-base leading-8 text-white/70 md:text-lg">{currentMedia.about.overview}</p>
        <p className="text-base leading-8 text-white/55 md:text-lg">{currentMedia.about.conclusion}</p>
      </div>

      <div className="glass-card flex flex-col justify-between rounded-[2rem] p-6 md:p-8">
        <div>
          <p className="mb-3 text-xs font-semibold tracking-[0.28em] text-[#CCFF00] uppercase">Component notes</p>
          <ul className="space-y-3 text-sm leading-7 text-white/70 md:text-base">
            <li>Supports both image and video media.</li>
            <li>Uses client-side state only and needs no extra provider.</li>
            <li>Expands responsively for touch and wheel input.</li>
            <li>Best mounted at the top of a page because it temporarily owns scroll progression.</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export const VideoExpansionTextBlend = () => {
  const mediaType = 'video';
  const currentMedia = sampleMediaContent[mediaType];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    window.dispatchEvent(new Event('resetSection'));
  }, []);

  return (
    <div className="min-h-screen">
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
        <MediaContentBlock mediaType={mediaType} />
      </ScrollExpandMedia>
    </div>
  );
};

export const ImageExpansionTextBlend = () => {
  const mediaType = 'image';
  const currentMedia = sampleMediaContent[mediaType];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    window.dispatchEvent(new Event('resetSection'));
  }, []);

  return (
    <div className="min-h-screen">
      <ScrollExpandMedia
        mediaType={mediaType}
        mediaSrc={currentMedia.src}
        bgImageSrc={currentMedia.background}
        title={currentMedia.title}
        date={currentMedia.date}
        scrollToExpand={currentMedia.scrollToExpand}
        textBlend
      >
        <MediaContentBlock mediaType={mediaType} />
      </ScrollExpandMedia>
    </div>
  );
};

export const VideoExpansion = () => {
  const mediaType = 'video';
  const currentMedia = sampleMediaContent[mediaType];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    window.dispatchEvent(new Event('resetSection'));
  }, []);

  return (
    <div className="min-h-screen">
      <ScrollExpandMedia
        mediaType={mediaType}
        mediaSrc={currentMedia.src}
        posterSrc={currentMedia.poster}
        bgImageSrc={currentMedia.background}
        title={currentMedia.title}
        date={currentMedia.date}
        scrollToExpand={currentMedia.scrollToExpand}
      >
        <MediaContentBlock mediaType={mediaType} />
      </ScrollExpandMedia>
    </div>
  );
};

export const ImageExpansion = () => {
  const mediaType = 'image';
  const currentMedia = sampleMediaContent[mediaType];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    window.dispatchEvent(new Event('resetSection'));
  }, []);

  return (
    <div className="min-h-screen">
      <ScrollExpandMedia
        mediaType={mediaType}
        mediaSrc={currentMedia.src}
        bgImageSrc={currentMedia.background}
        title={currentMedia.title}
        date={currentMedia.date}
        scrollToExpand={currentMedia.scrollToExpand}
      >
        <MediaContentBlock mediaType={mediaType} />
      </ScrollExpandMedia>
    </div>
  );
};

const ScrollExpansionHeroDemo = () => {
  const [mediaType, setMediaType] = useState<'video' | 'image'>('image');
  const currentMedia = sampleMediaContent[mediaType];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    window.dispatchEvent(new Event('resetSection'));
  }, [mediaType]);

  return (
    <div className="min-h-screen">
      <div className="fixed top-24 right-4 z-50 flex gap-2 md:right-6">
        <button
          type="button"
          onClick={() => setMediaType('video')}
          className={`rounded-full px-4 py-2 text-sm transition ${
            mediaType === 'video'
              ? 'bg-white text-black'
              : 'border border-white/20 bg-black/50 text-white'
          }`}
        >
          Video
        </button>
        <button
          type="button"
          onClick={() => setMediaType('image')}
          className={`rounded-full px-4 py-2 text-sm transition ${
            mediaType === 'image'
              ? 'bg-white text-black'
              : 'border border-white/20 bg-black/50 text-white'
          }`}
        >
          Image
        </button>
      </div>

      <ScrollExpandMedia
        mediaType={mediaType}
        mediaSrc={currentMedia.src}
        posterSrc={mediaType === 'video' ? currentMedia.poster : undefined}
        bgImageSrc={currentMedia.background}
        title={currentMedia.title}
        date={currentMedia.date}
        scrollToExpand={currentMedia.scrollToExpand}
      >
        <MediaContentBlock mediaType={mediaType} />
      </ScrollExpandMedia>
    </div>
  );
};

export default ScrollExpansionHeroDemo;
