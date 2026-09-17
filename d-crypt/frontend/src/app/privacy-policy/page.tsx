import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy — D-Crypt",
  description:
    "Plain-language explanation of how D-Crypt handles data in memory, encryption, and automatic deletion.",
};

export default function PrivacyPolicyPage() {
  return (
    <article className="mx-auto max-w-2xl px-6 pt-32 pb-24 text-text-secondary sm:px-8">
      <header className="mb-12 border-b border-hairline pb-8">
        <h1 className="font-display text-3xl font-light tracking-tight text-text-primary sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="mt-3 text-sm text-text-secondary">
          Last updated: September 2026
        </p>
      </header>

      <div className="space-y-10 text-[0.95rem] leading-relaxed">
        <section className="space-y-3">
          <h2 className="font-display text-xl font-normal text-text-primary">
            1. In-memory processing
          </h2>
          <p>
            When you upload a file, dataset, or prompt to D-Crypt, it is loaded
            into volatile memory for scanning and inspection. We do not write
            your original uploaded content to persistent disk storage or
            databases. Once the inspection cycle finishes and your session ends,
            the raw input is discarded from memory.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-normal text-text-primary">
            2. Transformed data & encryption at rest
          </h2>
          <p>
            Only the transformed or masked output that you explicitly approve is
            ever retained. If you choose to generate a shareable link, the
            protected payload is encrypted at rest using strong cryptographic
            standards before being stored.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-normal text-text-primary">
            3. Scheduled expiration & actual deletion
          </h2>
          <p>
            Every shared link has an expiration schedule or maximum view count.
            When that limit is reached, the associated record and ciphertext are
            permanently deleted from our servers — not simply marked hidden or
            flagged inactive, but actually removed.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-normal text-text-primary">
            4. Detection limitations
          </h2>
          <p>
            Our automated pattern matching identifies candidate emails, phone
            numbers, identifiers, passwords, and other high-risk tokens.
            However, automated detection is never foolproof: it can miss obscure
            formats and can produce false positives. Every match is presented to
            you for review so that you can verify and decide what leaves.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-normal text-text-primary">
            5. Minimal audit logs
          </h2>
          <p>
            System audit logs capture only operational metadata: request
            timestamps, operation status, and category counts (for example,
            recording that 4 email patterns were flagged). Audit logs never
            contain original file contents, matched sensitive strings, or prompt
            text.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-normal text-text-primary">
            6. Project scope & contact
          </h2>
          <p>
            D-Crypt is a student mini-project created by Sameer, Aishwarya, and
            Devendra. We do not operate a commercial support desk or corporate
            legal entity. If you have questions, feedback, or discover an issue,
            please open an issue directly in our{" "}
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
