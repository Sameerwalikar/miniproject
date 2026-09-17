export function Features() {
  return (
    <section id="features" className="w-full border-t border-hairline px-6 py-28 sm:px-10 lg:px-20">
      <div className="mx-auto max-w-6xl">
        <h2 className="font-display text-2xl font-light tracking-tight text-text-primary sm:text-3xl mb-16">
          How it works
        </h2>

        <div className="flex flex-col">
          <div className="border-t border-hairline py-12 transition-colors duration-200 hover:border-accent">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:gap-8">
              <div className="md:col-span-5">
                <h3 className="font-display text-lg font-normal text-text-primary sm:text-xl">
                  See what&apos;s inside before it leaves
                </h3>
              </div>
              <div className="md:col-span-7">
                <p className="max-w-xl text-[0.95rem] leading-relaxed text-text-secondary">
                  Every email, phone number, ID, password, or name gets found and shown
                  to you — grouped clearly, before anything is sent anywhere.
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-hairline py-12 transition-colors duration-200 hover:border-accent">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:gap-8">
              <div className="md:col-span-5">
                <h3 className="font-display text-lg font-normal text-text-primary sm:text-xl">
                  Decide, field by field
                </h3>
              </div>
              <div className="md:col-span-7">
                <p className="max-w-xl text-[0.95rem] leading-relaxed text-text-secondary">
                  Mask it, swap it for a consistent stand-in, generalize it, or drop it
                  outright. Every choice is yours, one at a time.
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-hairline py-12 transition-colors duration-200 hover:border-accent">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:gap-8">
              <div className="md:col-span-5">
                <h3 className="font-display text-lg font-normal text-text-primary sm:text-xl">
                  Check your own work
                </h3>
              </div>
              <div className="md:col-span-7">
                <p className="max-w-xl text-[0.95rem] leading-relaxed text-text-secondary">
                  A before-and-after score shows what actually changed, and a separate
                  warning catches when a few &apos;safe&apos; fields together could still identify
                  someone.
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-hairline py-12 transition-colors duration-200 hover:border-accent">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:gap-8">
              <div className="md:col-span-5">
                <h3 className="font-display text-lg font-normal text-text-primary sm:text-xl">
                  Send it, then it&apos;s gone
                </h3>
              </div>
              <div className="md:col-span-7">
                <p className="max-w-xl text-[0.95rem] leading-relaxed text-text-secondary">
                  Shared links expire and files delete themselves. Nothing sits around
                  waiting to leak.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
