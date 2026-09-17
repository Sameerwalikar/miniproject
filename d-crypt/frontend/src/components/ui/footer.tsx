"use client";

import Image from "next/image";
import Link from "next/link";

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="w-full border-t border-hairline bg-bg px-6 py-16 sm:px-10 lg:px-20">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col justify-between gap-12 md:flex-row">
          {/* Brand block */}
          <div className="max-w-xs">
            <Link
              href="/"
              className="flex items-center gap-3 transition-opacity duration-150 ease-out hover:opacity-85 focus-visible:ring-1 focus-visible:ring-accent"
            >
              <div className="relative h-8 w-8 shrink-0">
                <Image
                  src="/logo.svg"
                  alt="D-Crypt logo"
                  width={32}
                  height={32}
                  className="h-8 w-8 object-contain"
                />
              </div>
              <h2 className="font-display text-lg font-light tracking-tight text-text-primary">
                D-Crypt
              </h2>
            </Link>

            <p className="mt-4 text-sm leading-relaxed text-text-secondary">
              Made by Sameer, Aishwarya, Devendra
            </p>

            <p className="mt-4 text-xs text-text-secondary">
              © {currentYear} D-Crypt.
            </p>
          </div>

          {/* Links columns */}
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 sm:gap-16">
            <div>
              <h3 className="font-display text-sm font-medium tracking-tight text-text-primary">
                Pages
              </h3>
              <ul className="mt-4 space-y-3 text-sm">
                <li>
                  <Link
                    href="/#how-it-works"
                    className="text-text-secondary transition-colors duration-150 ease-out hover:text-text-primary focus-visible:ring-1 focus-visible:ring-accent"
                  >
                    How it works
                  </Link>
                </li>
                <li>
                  <Link
                    href="/#why-dcrypt"
                    className="text-text-secondary transition-colors duration-150 ease-out hover:text-text-primary focus-visible:ring-1 focus-visible:ring-accent"
                  >
                    Why D-Crypt
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-display text-sm font-medium tracking-tight text-text-primary">
                Socials
              </h3>
              <ul className="mt-4 space-y-3 text-sm">
                <li>
                  <Link
                    href="https://github.com/Sameerwalikar/miniproject"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-text-secondary transition-colors duration-150 ease-out hover:text-text-primary focus-visible:ring-1 focus-visible:ring-accent"
                  >
                    Github
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-display text-sm font-medium tracking-tight text-text-primary">
                Legal
              </h3>
              <ul className="mt-4 space-y-3 text-sm">
                <li>
                  <Link
                    href="/privacy-policy"
                    className="text-text-secondary transition-colors duration-150 ease-out hover:text-text-primary focus-visible:ring-1 focus-visible:ring-accent"
                  >
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link
                    href="/tos"
                    className="text-text-secondary transition-colors duration-150 ease-out hover:text-text-primary focus-visible:ring-1 focus-visible:ring-accent"
                  >
                    Terms of Service
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Big Watermark */}
        <div className="mt-16 flex w-full select-none items-center justify-center overflow-hidden border-t border-hairline/60 pt-10">
          <h1 className="font-display text-center text-4xl font-bold tracking-tighter sm:text-6xl md:text-8xl lg:text-[10rem] bg-clip-text text-transparent bg-gradient-to-b from-[#252830] to-bg pointer-events-none">
            D-Crypt
          </h1>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
