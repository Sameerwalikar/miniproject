export function Footer() {
  return (
    <footer className="w-full border-t border-hairline px-6 py-16 sm:px-10 lg:px-20">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col justify-between gap-10 md:flex-row md:items-start">
          <div>
            <span className="font-display text-lg font-light tracking-tight text-text-primary">
              D-Crypt
            </span>
            <p className="mt-2 text-sm text-text-secondary">
              A privacy gateway for what you&apos;re about to share.
            </p>
          </div>

          <nav className="flex items-center gap-8 text-sm text-text-secondary">
            <a
              href="#product"
              className="transition hover:text-text-primary focus-visible:ring-1 focus-visible:ring-accent"
            >
              Product
            </a>
            <a
              href="#how-it-works"
              className="transition hover:text-text-primary focus-visible:ring-1 focus-visible:ring-accent"
            >
              How it works
            </a>
            <a
              href="#docs"
              className="transition hover:text-text-primary focus-visible:ring-1 focus-visible:ring-accent"
            >
              Docs
            </a>
          </nav>
        </div>

        <div className="mt-16 border-t border-hairline pt-8 text-xs text-text-secondary">
          <p>© 2026 D-Crypt</p>
        </div>
      </div>
    </footer>
  );
}
