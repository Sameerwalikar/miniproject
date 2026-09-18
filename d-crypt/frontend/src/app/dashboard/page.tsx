"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { motion, type Variants } from "motion/react";
import { Skeleton } from "@/components/ui/skeleton";
import { DashboardCard } from "@/components/dashboard/dashboard-card";
import { CoverageCard } from "@/components/dashboard/coverage-card";
import { InsightCard } from "@/components/dashboard/insight-card";
import { OverviewStats } from "@/components/dashboard/overview-stats";
import { RecentActivity } from "@/components/dashboard/recent-activity";

// Lazy-load the chart component without SSR to avoid blocking initial render
const ActivityChart = dynamic(
  () =>
    import("@/components/dashboard/activity-chart").then(
      (mod) => mod.ActivityChart
    ),
  {
    ssr: false,
    loading: () => (
      <DashboardCard className="h-full flex flex-col justify-between">
        <div>
          <Skeleton className="h-6 w-40 bg-[#14161B]" />
          <Skeleton className="mt-2 h-4 w-64 bg-[#14161B]" />
        </div>
        <div className="mt-6">
          <Skeleton className="h-[260px] w-full rounded-xl bg-[#14161B]" />
        </div>
      </DashboardCard>
    ),
  }
);

// Staggered card animation container variants
const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.07,
    },
  },
};

const cardItemVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.35,
      ease: "easeOut",
    },
  },
};

export default function DashboardOverviewPage() {
  return (
    <motion.div
      className="space-y-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* Page Header */}
      <div>
        <h1 className="font-display text-3xl font-light tracking-tight text-[#F4F2EC] sm:text-4xl">
          Overview
        </h1>
        <p className="mt-2 text-sm text-[#8B8F98]">
          What&apos;s happened across your shares recently.
        </p>
      </div>

      {/* Row 1 — 3-column Grid: Chart (2 cols) & Two Stacked Cards (1 col) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <motion.div variants={cardItemVariants} className="lg:col-span-2">
          <ActivityChart />
        </motion.div>
        <div className="flex flex-col gap-4 lg:col-span-1">
          <motion.div variants={cardItemVariants} className="flex-1">
            <CoverageCard />
          </motion.div>
          <motion.div variants={cardItemVariants} className="flex-1">
            <InsightCard />
          </motion.div>
        </div>
      </div>

      {/* Row 2 — Full-width 3-Card KPI Strip */}
      <motion.div variants={cardItemVariants}>
        <OverviewStats />
      </motion.div>

      {/* Row 3 — Full-width Recent Activity Card */}
      <motion.div variants={cardItemVariants}>
        <RecentActivity />
      </motion.div>
    </motion.div>
  );
}
