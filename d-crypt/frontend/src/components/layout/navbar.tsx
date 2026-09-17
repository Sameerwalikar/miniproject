"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

interface NavItem {
  name: string;
  href: string;
  id: string;
}

const NAV_ITEMS: NavItem[] = [
  { name: "How it works", href: "/#how-it-works", id: "how-it-works" },
  { name: "Why D-Crypt", href: "/#why-dcrypt", id: "why-dcrypt" },
];

export function Navbar() {
  const [activeId, setActiveId] = useState<string>("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [underlineStyle, setUnderlineStyle] = useState<{ left: number; width: number; opacity: number }>({
    left: 0,
    width: 0,
    opacity: 0,
  });

  const navItemRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  useEffect(() => {
    const observerOptions = {
      root: null,
      rootMargin: "-20% 0px -60% 0px",
      threshold: 0.1,
    };

    const handleIntersect: IntersectionObserverCallback = (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setActiveId(entry.target.id);
        }
      });
    };

    const observer = new IntersectionObserver(handleIntersect, observerOptions);

    NAV_ITEMS.forEach((item) => {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (activeId && navItemRefs.current[activeId]) {
      const el = navItemRefs.current[activeId];
      if (el) {
        setUnderlineStyle({
          left: el.offsetLeft,
          width: el.offsetWidth,
          opacity: 1,
        });
      }
    } else {
      setUnderlineStyle((prev) => ({ ...prev, opacity: 0 }));
    }
  }, [activeId]);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 w-full border-b border-hairline bg-[#050608]/60 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 sm:px-10 lg:px-20">
        {/* Left: Logo */}
        <Link
          href="/"
          className="flex items-center gap-3 transition-opacity duration-150 ease-out hover:opacity-85 focus-visible:ring-1 focus-visible:ring-accent"
          aria-label="D-Crypt Home"
        >
          <div className="relative h-8 w-8 shrink-0">
            <Image
              src="/logo.svg"
              alt="D-Crypt logo"
              width={32}
              height={32}
              priority
              className="h-8 w-8 object-contain"
            />
          </div>
          <span className="font-display text-lg font-light tracking-tight text-text-primary">
            D-Crypt
          </span>
        </Link>

        {/* Center: Desktop Nav with State-driven Animated Underline */}
        <nav className="relative hidden items-center gap-8 md:flex">
          {NAV_ITEMS.map((item) => {
            const isActive = activeId === item.id;
            return (
              <Link
                key={item.id}
                href={item.href}
                ref={(node) => {
                  navItemRefs.current[item.id] = node;
                }}
                className={`py-2 text-sm transition-colors duration-150 ease-out focus-visible:ring-1 focus-visible:ring-accent ${
                  isActive
                    ? "text-text-primary"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                {item.name}
              </Link>
            );
          })}

          {/* 2px accent underline tracking active item */}
          <span
            className="pointer-events-none absolute bottom-0 h-[2px] bg-accent transition-all duration-300 ease-out"
            style={{
              left: `${underlineStyle.left}px`,
              width: `${underlineStyle.width}px`,
              opacity: underlineStyle.opacity,
            }}
            aria-hidden="true"
          />
        </nav>

        {/* Right side: Action CTA + Mobile Hamburger */}
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard"
            className="rounded-full border border-accent bg-transparent px-4 py-2 text-xs font-medium text-accent transition-all duration-150 ease-out hover:scale-[1.02] hover:bg-accent/10 focus-visible:ring-1 focus-visible:ring-accent sm:px-5 sm:py-2.5 sm:text-sm"
          >
            Explore dashboard
          </Link>

          {/* Hamburger toggle on mobile */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="flex h-9 w-9 items-center justify-center rounded-md border border-hairline text-text-secondary transition-colors duration-150 ease-out hover:border-text-secondary/50 hover:text-text-primary md:hidden focus-visible:ring-1 focus-visible:ring-accent"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            <svg
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              {mobileMenuOpen ? (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.5"
                  d="M6 18L18 6M6 6l12 12"
                />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.5"
                  d="M4 6h16M4 12h16M4 18h16"
                />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="border-b border-hairline bg-[#050608]/95 px-6 py-4 backdrop-blur-xl md:hidden">
          <nav className="flex flex-col space-y-3">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`py-2 text-sm transition-colors duration-150 ease-out ${
                  activeId === item.id
                    ? "text-accent font-medium"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                {item.name}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
