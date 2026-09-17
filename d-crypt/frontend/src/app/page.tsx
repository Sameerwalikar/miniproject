import { Hero } from "@/components/landing/hero";
import { BentoCards } from "@/components/ui/bento-cards";
import { WhyDCrypt } from "@/components/landing/why-dcrypt";

export default function Page() {
  return (
    <main className="min-h-screen bg-bg text-text-primary">
      <Hero />
      <BentoCards />
      <WhyDCrypt />
    </main>
  );
}
