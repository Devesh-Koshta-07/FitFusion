'use client';

import { ContainerScroll } from '@/components/ui/container-scroll-animation';

export function HeroScrollDemo() {
  return (
    <div className="flex flex-col overflow-hidden bg-[#050505] pb-[500px] pt-[1000px]">
      <ContainerScroll
        titleComponent={
          <>
            <p className="mb-5 text-xs font-semibold tracking-[0.32em] text-[#CCFF00] uppercase">Container Scroll</p>
            <h1 className="text-4xl font-semibold text-white md:text-6xl">
              Turn product previews into <br />
              <span className="mt-1 block bg-gradient-to-r from-[#CCFF00] to-cyan-300 bg-clip-text font-bold leading-none text-transparent md:text-[6rem]">
                cinematic scroll reveals
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-3xl text-base leading-8 text-white/60 md:text-lg">
              The container scroll card is integrated as a source component, so you can drop in dashboard shots,
              product previews, or campaign art and get a dramatic perspective animation tied to scroll.
            </p>
          </>
        }
      >
        <img
          src="https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=1600&auto=format&fit=crop"
          alt="Athlete training in a premium gym"
          className="mx-auto h-full rounded-2xl object-cover object-center"
          draggable={false}
        />
      </ContainerScroll>
    </div>
  );
}

export default HeroScrollDemo;
