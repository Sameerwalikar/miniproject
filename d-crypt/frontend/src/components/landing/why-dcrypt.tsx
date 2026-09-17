export function WhyDCrypt() {
  return (
    <section id="why-dcrypt" className="w-full border-t border-hairline px-6 py-28 sm:px-10 lg:px-20">
      <div className="mx-auto max-w-6xl">
        <h2 className="font-display text-2xl font-light tracking-tight text-text-primary sm:text-3xl mb-16">
          Why D-Crypt
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 md:divide-x md:divide-hairline">
          {/* Left column: The usual way */}
          <div className="pb-12 md:pb-0 md:pr-12 lg:pr-16">
            <h3 className="font-display text-lg font-normal text-text-secondary sm:text-xl mb-8">
              The usual way
            </h3>
            <ul className="space-y-6">
              <li className="text-[0.95rem] leading-relaxed text-text-secondary">
                Find-and-replace scripts that blindly strip anything that looks like
                a name
              </li>
              <li className="text-[0.95rem] leading-relaxed text-text-secondary">
                No way to tell if it actually worked
              </li>
              <li className="text-[0.95rem] leading-relaxed text-text-secondary">
                Files sitting on a server indefinitely
              </li>
              <li className="text-[0.95rem] leading-relaxed text-text-secondary">
                Quiet failure — you find out something leaked after it already has
              </li>
            </ul>
          </div>

          {/* Right column: D-Crypt */}
          <div className="pt-12 border-t border-hairline md:border-t-0 md:pt-0 md:pl-12 lg:pl-16">
            <h3 className="font-display text-lg font-normal text-text-primary sm:text-xl mb-8">
              D-Crypt
            </h3>
            <ul className="space-y-6">
              <li className="text-[0.95rem] leading-relaxed text-text-primary">
                Every match reviewed, correctable, and shown with its confidence
              </li>
              <li className="text-[0.95rem] leading-relaxed text-text-primary">
                A before/after score plus a mandatory re-check of the result
              </li>
              <li className="text-[0.95rem] leading-relaxed text-text-primary">
                Original file processed in memory and discarded, not stored
              </li>
              <li className="text-[0.95rem] leading-relaxed text-text-primary">
                Explicit warnings when a combination of fields is still risky
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
