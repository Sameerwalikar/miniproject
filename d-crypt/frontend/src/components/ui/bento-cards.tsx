"use client";

import React from "react";
import { cn } from "@/lib/utils";

const cardContents = [
  {
    title: "Detect",
    description:
      "Every email, phone number, ID, password, or name gets found and shown to you — grouped clearly, before anything is sent anywhere.",
  },
  {
    title: "Review, field by field",
    description:
      "Nothing is auto-decided. You see every match, its confidence, and choose what happens to it — one field at a time.",
  },
  {
    title: "Transform",
    description:
      "Mask it, swap it for a consistent stand-in, generalize it, or drop it outright. Whatever fits the field.",
  },
  {
    title: "Verify",
    description:
      "A before-and-after score shows what actually changed. A separate check flags when a few 'safe' fields together could still identify someone.",
  },
  {
    title: "Share, then it's gone",
    description:
      "Links expire and files delete themselves. Nothing sits around waiting to leak.",
  },
];

const PlusCard: React.FC<{
  className?: string;
  title: string;
  description: string;
}> = ({ className = "", title, description }) => {
  return (
    <div
      className={cn(
        "relative rounded-lg border border-dashed border-hairline bg-[#0A0B0E] p-6 min-h-[200px] flex flex-col justify-between transition-colors duration-200 hover:border-accent/40",
        className
      )}
    >
      <CornerPlusIcons />
      {/* Content */}
      <div className="relative z-10 space-y-3">
        <h3 className="font-display text-xl font-normal text-text-primary">
          {title}
        </h3>
        <p className="text-[0.95rem] leading-relaxed text-text-secondary">
          {description}
        </p>
      </div>
    </div>
  );
};

const CornerPlusIcons = () => (
  <>
    <PlusIcon className="absolute -top-3 -left-3" />
    <PlusIcon className="absolute -top-3 -right-3" />
    <PlusIcon className="absolute -bottom-3 -left-3" />
    <PlusIcon className="absolute -bottom-3 -right-3" />
  </>
);

const PlusIcon = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    width={24}
    height={24}
    strokeWidth="1"
    stroke="currentColor"
    className={cn("text-[#2D3039] size-6", className)}
    aria-hidden="true"
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m6-6H6" />
  </svg>
);

export function BentoCards() {
  return (
    <section
      id="how-it-works"
      className="w-full border-t border-hairline bg-bg px-6 py-28 sm:px-10 lg:px-20"
    >
      <div className="mx-auto max-w-6xl">
        <div className="mb-14">
          <h2 className="font-display text-2xl font-light tracking-tight text-text-primary sm:text-3xl">
            How it works
          </h2>
          <p className="mt-3 text-sm text-text-secondary">
            Everything you share leaves a trace. Here is how you control what stays.
          </p>
        </div>

        {/* Responsive Grid */}
        <div className="grid auto-rows-auto grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <PlusCard
            {...cardContents[0]}
            className="lg:col-span-3 lg:row-span-2"
          />
          <PlusCard
            {...cardContents[1]}
            className="lg:col-span-3 lg:row-span-2"
          />
          <PlusCard
            {...cardContents[2]}
            className="lg:col-span-2 lg:row-span-1"
          />
          <PlusCard
            {...cardContents[3]}
            className="lg:col-span-2 lg:row-span-1"
          />
          <PlusCard
            {...cardContents[4]}
            className="lg:col-span-2 lg:row-span-1"
          />
        </div>

        {/* Section closer */}
        <div className="mt-14 border-t border-hairline pt-6 text-right">
          <p className="text-sm text-text-secondary">
            Every step is reviewable. None of them are automatic.
          </p>
        </div>
      </div>
    </section>
  );
}

export default BentoCards;
