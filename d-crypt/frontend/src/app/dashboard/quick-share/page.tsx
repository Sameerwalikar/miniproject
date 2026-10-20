"use client";

import * as React from "react";
import { motion, type Variants } from "motion/react";
import { RoleCard } from "@/components/dashboard/role-card";

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: "easeOut" },
  },
};

export default function QuickSharePage() {
  return (
    <motion.div
      className="space-y-10"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* Page Header */}
      <div>
        <h1 className="font-display text-3xl font-light tracking-tight text-[#F4F2EC] sm:text-4xl">
          Quick Share
        </h1>
        <p className="mt-2 text-sm text-[#8B8F98]">
          Choose your role to get started.
        </p>
      </div>

      {/* Role Selection Cards */}
      <motion.div
        variants={itemVariants}
        className="flex flex-row flex-wrap items-center justify-center gap-8 py-8"
      >
        {/* Card 1 — Sender */}
        <RoleCard
          role="sender"
          imageSrc="/sender.png"
          name="I'm a Sender"
          description="Upload a file and get a 6-digit code to share."
          href="/dashboard/quick-share/send"
        />

        {/* Card 2 — Receiver */}
        <RoleCard
          role="receiver"
          imageSrc="/receiver.png"
          name="I'm a Receiver"
          description="Enter the code you received to download the file."
          href="/dashboard/quick-share/receive"
        />
      </motion.div>
    </motion.div>
  );
}
