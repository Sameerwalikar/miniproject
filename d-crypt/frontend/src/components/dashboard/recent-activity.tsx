"use client";

import * as React from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { FileLock2, Send, MessageSquareLock } from "lucide-react";
import { DashboardCard } from "@/components/dashboard/dashboard-card";

// TODO: replace with real data from /api/activity once backend exists
interface ActivityEvent {
  id: string;
  action: string;
  detail: string;
  timestamp: string;
  icon: React.ComponentType<{ className?: string }>;
}

const RECENT_ACTIVITIES: ActivityEvent[] = [
  {
    id: "act-1",
    action: "Secured a dataset",
    detail: "employees_export.csv",
    timestamp: "2h ago",
    icon: FileLock2,
  },
  {
    id: "act-2",
    action: "Shared a file",
    detail: "6 views remaining",
    timestamp: "5h ago",
    icon: Send,
  },
  {
    id: "act-3",
    action: "Secured a prompt",
    detail: "3 items masked",
    timestamp: "yesterday",
    icon: MessageSquareLock,
  },
  {
    id: "act-4",
    action: "Secured a dataset",
    detail: "q3_financial_dump.json",
    timestamp: "2d ago",
    icon: FileLock2,
  },
  {
    id: "act-5",
    action: "Shared a file",
    detail: "passcode verified · link expired",
    timestamp: "3d ago",
    icon: Send,
  },
];

interface RecentActivityProps {
  isLoading?: boolean;
}

export function RecentActivity({ isLoading = false }: RecentActivityProps) {
  if (isLoading) {
    return (
      <DashboardCard className="w-full">
        <div>
          <Skeleton className="h-6 w-36 bg-[#14161B]" />
          <Skeleton className="mt-2 h-4 w-60 bg-[#14161B]" />
        </div>
        <div className="mt-6 space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-center gap-3 p-2">
              <Skeleton className="h-8 w-8 rounded-lg bg-[#14161B] shrink-0" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-4 w-3/4 bg-[#14161B]" />
                <Skeleton className="h-3 w-1/3 bg-[#14161B]" />
              </div>
            </div>
          ))}
        </div>
      </DashboardCard>
    );
  }

  return (
    <DashboardCard className="w-full">
      <div>
        <h2 className="font-display text-lg font-medium tracking-tight text-[#F4F2EC]">
          Recent activity
        </h2>
        <p className="mt-1 text-xs text-[#8B8F98]">
          What&apos;s happened across your recent shares.
        </p>
      </div>

      <div className="mt-6">
        <ul className="divide-y divide-[#1B1D22]">
          {RECENT_ACTIVITIES.map((activity) => {
            const Icon = activity.icon;
            return (
              <li
                key={activity.id}
                className="flex items-center gap-3 rounded-xl p-3 transition-colors duration-150 hover:bg-white/[0.02] cursor-default"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#800020]/25 text-[#E899A8]">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm text-[#F4F2EC]">
                    <span className="font-normal">{activity.action}</span>
                    <span className="text-[#8B8F98]"> — </span>
                    <span className="text-[#F4F2EC]/90">{activity.detail}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-[#8B8F98]">
                    {activity.timestamp}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </DashboardCard>
  );
}
