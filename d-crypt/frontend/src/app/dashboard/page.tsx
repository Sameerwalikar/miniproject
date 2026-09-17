import Link from "next/link";

export default function DashboardPlaceholder() {
  return (
    <div className="flex min-h-[80vh] items-center justify-center px-6 pt-24">
      <div className="text-center">
        <h1 className="font-display text-3xl font-light tracking-tight text-text-primary sm:text-4xl">
          Dashboard — coming soon
        </h1>
        <p className="mt-4 text-sm text-text-secondary">
          The privacy control panel and audit metrics are under construction.
        </p>
        <div className="mt-8">
          <Link
            href="/"
            className="inline-block rounded-full border border-hairline px-6 py-2.5 text-sm text-text-secondary transition-colors duration-150 ease-out hover:border-text-secondary/50 hover:text-text-primary focus-visible:ring-1 focus-visible:ring-accent"
          >
            Back to landing page
          </Link>
        </div>
      </div>
    </div>
  );
}
