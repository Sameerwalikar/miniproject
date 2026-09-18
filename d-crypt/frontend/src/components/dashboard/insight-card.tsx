"use client";

import * as React from "react";
import { ShieldCheck } from "lucide-react";
import { DashboardCard } from "@/components/dashboard/dashboard-card";

// TODO: replace with real data from /api/insights once backend exists
export function InsightCard() {
  return (
    <DashboardCard className="flex flex-col justify-between">
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#800020]/25 text-[#E899A8]">
          <ShieldCheck className="h-4 w-4" />
        </div>
        <h3 className="font-display text-sm font-medium tracking-tight text-[#F4F2EC]">
          Quasi-identifier check
        </h3>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-[#8B8F98]">
        Your last dataset share had{" "}
        <span className="font-medium text-[#F4F2EC]">no combinations</span> that
        could re-identify a row.
      </p>
    </DashboardCard>
  );
}
