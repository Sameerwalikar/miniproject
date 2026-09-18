import * as React from "react";
import { cn } from "@/lib/utils";

interface DashboardCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "hero";
  children: React.ReactNode;
}

export function DashboardCard({
  variant = "default",
  className,
  children,
  ...props
}: DashboardCardProps) {
  if (variant === "hero") {
    return (
      <div
        className={cn(
          "rounded-2xl bg-[#800020] p-6 text-[#F4F2EC] transition-all duration-300 ease-out hover:-translate-y-[2px] shadow-lg",
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-2xl border border-[#1B1D22] bg-[#0A0B0E] p-6 text-[#F4F2EC] transition-all duration-300 ease-out hover:border-[#800020]/40 hover:-translate-y-[2px]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
