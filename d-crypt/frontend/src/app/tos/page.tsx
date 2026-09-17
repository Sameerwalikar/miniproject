import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service — D-Crypt",
  description:
    "Plain-language terms of use for D-Crypt, an academic engineering mini-project.",
};

export default function TermsOfServicePage() {
  return (
    <article className="mx-auto max-w-2xl px-6 pt-32 pb-24 text-text-secondary sm:px-8">
      <header className="mb-12 border-b border-hairline pb-8">
        <h1 className="font-display text-3xl font-light tracking-tight text-text-primary sm:text-4xl">
          Terms of Service
        </h1>
        <p className="mt-3 text-sm text-text-secondary">
          Last updated: September 2026
        </p>
      </header>

      <div className="space-y-10 text-[0.95rem] leading-relaxed">
        <section className="space-y-3">
          <h2 className="font-display text-xl font-normal text-text-primary">
            1. As-is academic prototype
          </h2>
          <p>
            D-Crypt is an academic prototype built as a mini-project by Sameer,
            Aishwarya, and Devendra. It is provided on an &quot;as-is&quot; and
            &quot;as-available&quot; basis without warranties of any kind, either
            express or implied, including uptime, reliability, or fitness for a
            particular purpose.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-normal text-text-primary">
            2. Best-effort detection & user review
          </h2>
          <p>
            Our automated pattern detection is designed to help you catch
            obvious leaks, but it cannot guarantee 100% detection accuracy. You
            are solely responsible for inspecting and reviewing matches before
            sharing, publishing, or transmitting data to external recipients.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-normal text-text-primary">
            3. Availability & changes
          </h2>
          <p>
            Because this is not a commercial service, features may change, be
            suspended, or be taken down entirely at any time without advance
            notice. We recommend not using D-Crypt as a sole backup or primary
            storage location for critical data.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-normal text-text-primary">
            4. Acceptable use
          </h2>
          <p>
            You agree not to use D-Crypt to process maliciously crafted payloads,
            conduct denial-of-service attempts against our infrastructure, or
            attempt to circumvent the cryptographic controls of the gateway.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-normal text-text-primary">
            5. Inquiries & project tracking
          </h2>
          <p>
            We do not have a commercial customer service channel. For issues,
            code contributions, or architecture feedback, please visit our{" "}
            <a
              href="https://github.com/Sameerwalikar/miniproject"
              target="_blank"
              rel="noopener noreferrer"
              className="text-text-primary underline decoration-hairline transition-colors duration-150 hover:decoration-accent focus-visible:ring-1 focus-visible:ring-accent"
            >
              GitHub repository
            </a>
            .
          </p>
        </section>
      </div>
    </article>
  );
}
