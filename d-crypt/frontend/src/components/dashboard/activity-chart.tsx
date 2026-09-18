"use client";

import * as React from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { DashboardCard } from "@/components/dashboard/dashboard-card";

// TODO: replace with real data from /api/risk-trends once backend exists
interface RiskPoint {
  date: string;
  score: number;
}

const RISK_SCORE_DATA: RiskPoint[] = [
  { date: "Sep 12", score: 68 },
  { date: "Sep 13", score: 54 },
  { date: "Sep 14", score: 45 },
  { date: "Sep 15", score: 58 },
  { date: "Sep 16", score: 32 },
  { date: "Sep 17", score: 28 },
  { date: "Sep 18", score: 18 },
];

const chartConfig: ChartConfig = {
  score: {
    label: "Risk Score",
    color: "#800020",
  },
};

interface ActivityChartProps {
  isLoading?: boolean;
}

export function ActivityChart({ isLoading = false }: ActivityChartProps) {
  if (isLoading) {
    return (
      <DashboardCard className="h-full flex flex-col justify-between">
        <div>
          <Skeleton className="h-6 w-40 bg-[#14161B]" />
          <Skeleton className="mt-2 h-4 w-64 bg-[#14161B]" />
        </div>
        <div className="mt-6">
          <Skeleton className="h-[260px] w-full rounded-xl bg-[#14161B]" />
        </div>
      </DashboardCard>
    );
  }

  return (
    <DashboardCard className="h-full flex flex-col justify-between">
      <div>
        <h2 className="font-display text-lg font-medium tracking-tight text-[#F4F2EC]">
          Risk score trend
        </h2>
        <p className="mt-1 text-xs text-[#8B8F98]">
          Average risk score across your active shares, last 7 days.
        </p>
      </div>

      <div className="mt-6 w-full">
        <ChartContainer config={chartConfig} className="h-[260px] w-full aspect-auto">
          <AreaChart
            data={RISK_SCORE_DATA}
            margin={{ top: 12, right: 12, left: -20, bottom: 0 }}
          >
            <defs>
              <linearGradient id="riskScoreGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#800020" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#800020" stopOpacity={0.0} />
              </linearGradient>
            </defs>

            {/* Horizontal dashed gridlines only */}
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="rgba(27,29,34,0.6)"
            />

            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              stroke="#8B8F98"
              fontSize={12}
            />

            <YAxis
              domain={[0, 100]}
              tickLine={false}
              axisLine={false}
              stroke="#8B8F98"
              fontSize={12}
              tickCount={5}
            />

            <ChartTooltip
              cursor={{ stroke: "#1B1D22", strokeWidth: 1, strokeDasharray: "3 3" }}
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const data = payload[0].payload as RiskPoint;
                  return (
                    <div className="rounded-lg border border-[#1B1D22] bg-[#0A0B0E] px-3 py-2 text-xs shadow-xl">
                      <p className="text-[11px] text-[#8B8F98]">{data.date}</p>
                      <p className="mt-0.5 font-display font-medium text-[#F4F2EC]">
                        Risk Score:{" "}
                        <span className="text-[#800020] font-bold">{data.score}</span>
                      </p>
                    </div>
                  );
                }
                return null;
              }}
            />

            <Area
              type="monotone"
              dataKey="score"
              stroke="#800020"
              strokeWidth={2}
              fill="url(#riskScoreGradient)"
              dot={{
                r: 3,
                fill: "#800020",
                stroke: "#F4F2EC",
                strokeWidth: 1.5,
              }}
              activeDot={{
                r: 6,
                fill: "#800020",
                stroke: "#0A0B0E",
                strokeWidth: 2,
              }}
            />
          </AreaChart>
        </ChartContainer>
      </div>
    </DashboardCard>
  );
}
