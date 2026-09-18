"use client";

import * as React from "react";
import { motion } from "motion/react";
import { DashboardCard } from "@/components/dashboard/dashboard-card";

// TODO: replace with real data from /api/risk-summary once backend exists
export function CoverageCard() {
  const percentage = 68;
  const target = 80;

  return (
    <DashboardCard className="flex flex-col justify-between">
      <div>
        <span className="text-[10px] font-medium uppercase tracking-wider text-[#8B8F98]">
          This week
        </span>
        <h3 className="mt-1 font-display text-base font-medium tracking-tight text-[#F4F2EC]">
          Average risk reduced
        </h3>
      </div>

      <div className="mt-4">
        <div className="flex items-baseline gap-2.5">
          <span className="font-display text-3xl md:text-4xl font-light tracking-tight text-[#F4F2EC]">
            {percentage}%
          </span>
          <span className="text-xs text-[#8B8F98]">
            Target: {target}%
          </span>
        </div>

        {/* Thin animated progress bar */}
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#1B1D22]">
          <motion.div
            className="h-full rounded-full bg-[#800020]"
            initial={{ width: 0 }}
            animate={{ width: `${percentage}%` }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />
        </div>
      </div>
    </DashboardCard>
  );
}
