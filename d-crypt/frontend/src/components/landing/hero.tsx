"use client";

import { useEffect, useState } from "react";
import { OrbitalHeroSection } from "@/components/ui/orbital-hero-section";

function useNarrow(query = "(max-width: 767px)") {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const m = window.matchMedia(query);
    const sync = () => setNarrow(m.matches);
    sync();
    m.addEventListener("change", sync);
    return () => m.removeEventListener("change", sync);
  }, [query]);
  return narrow;
}

export function Hero() {
  const narrow = useNarrow();

  return (
    <section className="relative min-h-[92svh] w-full md:min-h-[720px]">
      <OrbitalHeroSection
        focus={narrow ? [0.5, 0.86] : [0.74, 0.42]}
        scrim={narrow ? "top" : "left"}
        scrimStrength={narrow ? 0.94 : 0.92}
        viewRadius={narrow ? 2.1 : 3.1}
        lead={narrow ? 0.05 : 0.12}
        glow={narrow ? 0.5 : 1}
      >
        <div className="flex h-full min-h-[92svh] items-start px-6 pt-14 sm:px-10 md:min-h-[720px] md:items-center md:pt-0 lg:px-20">
          <div className="max-w-[34rem]">
            <h1 className="font-display text-[2.5rem] font-light leading-[1.05] tracking-[-0.03em] text-text-primary sm:text-6xl lg:text-[4.25rem]">
              Share the data.
              <br />
              Not what&apos;s hiding in it.
            </h1>

            <p className="mt-6 max-w-md text-[0.95rem] leading-relaxed text-text-secondary md:mt-7">
              D-Crypt scans your datasets and prompts, shows exactly what&apos;s
              exposed — names, numbers, keys — and lets you decide what leaves,
              before anything does.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3 md:mt-10">
              <a
                href="#scan"
                className="rounded-full border border-accent px-6 py-3 text-sm font-medium text-accent transition hover:bg-accent/10 focus-visible:ring-1 focus-visible:ring-accent"
              >
                Scan a file
              </a>
              <a
                href="#features"
                className="rounded-full border border-hairline px-6 py-3 text-sm text-text-secondary transition hover:border-text-secondary/50 hover:text-text-primary focus-visible:ring-1 focus-visible:ring-accent"
              >
                See how it works
              </a>
            </div>
          </div>
        </div>
      </OrbitalHeroSection>
    </section>
  );
}
