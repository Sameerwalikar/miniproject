"use client";

import * as React from "react";
import { MessageSquareLock, FileLock2, Send, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { DashboardCard } from "@/components/dashboard/dashboard-card";
import { cn } from "@/lib/utils";

// TODO: replace with real data from /api/stats once backend exists
interface StatItem {
  id: string;
  title: string;
  value: number;
  change: string;
  status: "up" | "down";
  icon: React.ComponentType<{ className?: string }>;
}

const STATS_DATA: StatItem[] = [
  {
    id: "prompts",
    title: "Prompts secured",
    value: 12,
    change: "+4 this week",
    status: "up",
    icon: MessageSquareLock,
  },
  {
    id: "datasets",
    title: "Datasets protected",
    value: 5,
    change: "+2 this week",
    status: "up",
    icon: FileLock2,
  },
  {
    id: "files",
    title: "Files shared",
    value: 8,
    change: "+3 this week",
    status: "up",
    icon: Send,
  },
];

interface OverviewStatsProps {
  isLoading?: boolean;
}

export function OverviewStats({ isLoading = false }: OverviewStatsProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <DashboardCard key={i} className="flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-28 bg-[#14161B]" />
              <Skeleton className="h-8 w-8 rounded-lg bg-[#14161B]" />
            </div>
            <div className="mt-4 space-y-2">
              <Skeleton className="h-9 w-16 bg-[#14161B]" />
              <Skeleton className="h-3 w-20 bg-[#14161B]" />
            </div>
          </DashboardCard>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {STATS_DATA.map((stat, index) => {
        const IconComponent = stat.icon;
        const isHero = index === 0;

        if (isHero) {
          return (
            <DashboardCard
              key={stat.id}
              variant="hero"
              className="flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#F4F2EC]/80">
                  {stat.title}
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F4F2EC]/15 text-[#F4F2EC]">
                  <IconComponent className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-4">
                <div className="font-display text-3xl md:text-4xl font-bold tracking-tight text-[#F4F2EC] tabular-nums">
                  {stat.value}
                </div>
                <p className="mt-1 text-xs text-[#F4F2EC]/75">
                  {stat.change}
                </p>
              </div>
            </DashboardCard>
          );
        }

        const isPositive = stat.status === "up";

        return (
          <DashboardCard
            key={stat.id}
            className={cn(
              "flex flex-col justify-between",
              isPositive
                ? "hover:border-emerald-500/50"
                : "hover:border-rose-500/50"
            )}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#8B8F98]">
                {stat.title}
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#800020]/25 text-[#E899A8]">
                <IconComponent className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-4 flex items-baseline justify-between gap-2">
              <div className="font-display text-3xl md:text-4xl font-light tracking-tight text-[#F4F2EC] tabular-nums">
                {stat.value}
              </div>
              <div
                className={cn(
                  "inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-xs font-semibold",
                  isPositive
                    ? "bg-emerald-500/10 text-emerald-400"
                    : "bg-rose-500/10 text-rose-400"
                )}
              >
                {isPositive ? (
                  <ArrowUpRight className="h-3 w-3" />
                ) : (
                  <ArrowDownRight className="h-3 w-3" />
                )}
                <span>{stat.change}</span>
              </div>
            </div>
          </DashboardCard>
        );
      })}
    </div>
  );
}
