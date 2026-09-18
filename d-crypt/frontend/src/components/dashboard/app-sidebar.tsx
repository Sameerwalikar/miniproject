"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconLayoutDashboard,
  IconShieldLock,
  IconDatabase,
  IconSend,
  IconSettings,
  IconLogout,
} from "@tabler/icons-react";
import { motion } from "motion/react";
import { useSidebar } from "@/components/ui/sidebar-primitive";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string; size?: number | string }>;
  exact?: boolean;
}

const WORKSPACE_NAV: NavItem[] = [
  {
    label: "Overview",
    href: "/dashboard",
    icon: IconLayoutDashboard,
    exact: true,
  },
  {
    label: "Secure Prompt",
    href: "/dashboard/secure-prompt",
    icon: IconShieldLock,
  },
  {
    label: "Secure Dataset",
    href: "/dashboard/secure-dataset",
    icon: IconDatabase,
  },
  {
    label: "Quick Share",
    href: "/dashboard/quick-share",
    icon: IconSend,
  },
];

const GENERAL_NAV: NavItem[] = [
  {
    label: "Settings",
    href: "/dashboard/settings",
    icon: IconSettings,
  },
  {
    label: "Log out",
    href: "/dashboard/logout",
    icon: IconLogout,
  },
];

export function AppSidebar() {
  const { open, animate } = useSidebar();
  const pathname = usePathname();

  const isLinkActive = (href: string, exact?: boolean) => {
    if (exact) {
      return pathname === href;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="flex h-full w-full flex-col justify-between">
      {/* Top section: Logo + Workspace nav + General nav */}
      <div className="flex flex-col gap-6">
        {/* Logo row */}
        <Link
          href="/dashboard"
          className="flex items-center gap-2.5 py-1 transition-opacity hover:opacity-90"
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center">
            <Image
              src="/logo.svg"
              alt="D-Crypt logo"
              width={28}
              height={28}
              className="h-7 w-7 shrink-0"
            />
          </div>
          <motion.span
            animate={{
              display: animate ? (open ? "inline-block" : "none") : "inline-block",
              opacity: animate ? (open ? 1 : 0) : 1,
            }}
            className="font-display text-base font-semibold tracking-tight text-[#F4F2EC] whitespace-nowrap"
          >
            D-Crypt
          </motion.span>
        </Link>

        {/* Workspace Group */}
        <div className="flex flex-col">
          <motion.p
            animate={{
              display: animate ? (open ? "block" : "none") : "block",
              opacity: animate ? (open ? 1 : 0) : 1,
            }}
            className="mb-2 px-2 text-[10px] font-medium uppercase tracking-wider text-[#8B8F98]"
          >
            Workspace
          </motion.p>
          <nav className="flex flex-col space-y-1">
            {WORKSPACE_NAV.map((item) => {
              const active = isLinkActive(item.href, item.exact);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "group/link flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-all duration-200",
                    active
                      ? "bg-[#800020]/25 text-[#F4F2EC]"
                      : "text-[#8B8F98] hover:text-[#F4F2EC] hover:translate-x-1"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0 transition-colors",
                      active ? "text-[#E899A8]" : "text-[#8B8F98] group-hover/link:text-[#F4F2EC]"
                    )}
                  />
                  <motion.span
                    animate={{
                      display: animate ? (open ? "inline-block" : "none") : "inline-block",
                      opacity: animate ? (open ? 1 : 0) : 1,
                    }}
                    className={cn(
                      "whitespace-nowrap transition-colors",
                      active ? "text-[#F4F2EC]" : "text-[#8B8F98] group-hover/link:text-[#F4F2EC]"
                    )}
                  >
                    {item.label}
                  </motion.span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* General Group */}
        <div className="flex flex-col">
          <motion.p
            animate={{
              display: animate ? (open ? "block" : "none") : "block",
              opacity: animate ? (open ? 1 : 0) : 1,
            }}
            className="mb-2 px-2 text-[10px] font-medium uppercase tracking-wider text-[#8B8F98]"
          >
            General
          </motion.p>
          <nav className="flex flex-col space-y-1">
            {GENERAL_NAV.map((item) => {
              const active = isLinkActive(item.href, item.exact);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "group/link flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-all duration-200",
                    active
                      ? "bg-[#800020]/25 text-[#F4F2EC]"
                      : "text-[#8B8F98] hover:text-[#F4F2EC] hover:translate-x-1"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0 transition-colors",
                      active ? "text-[#E899A8]" : "text-[#8B8F98] group-hover/link:text-[#F4F2EC]"
                    )}
                  />
                  <motion.span
                    animate={{
                      display: animate ? (open ? "inline-block" : "none") : "inline-block",
                      opacity: animate ? (open ? 1 : 0) : 1,
                    }}
                    className={cn(
                      "whitespace-nowrap transition-colors",
                      active ? "text-[#F4F2EC]" : "text-[#8B8F98] group-hover/link:text-[#F4F2EC]"
                    )}
                  >
                    {item.label}
                  </motion.span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Bottom of sidebar: Account row */}
      <div className="border-t border-[#1B1D22] pt-3">
        <div className="flex items-center gap-2.5 px-1 py-1">
          <Avatar size="sm" className="h-7 w-7 shrink-0 rounded-full border border-[#800020]/40 bg-[#800020]/25 text-[#F4F2EC]">
            <AvatarFallback className="bg-[#800020]/25 text-xs font-medium text-[#F4F2EC]">
              SW
            </AvatarFallback>
          </Avatar>
          <motion.div
            animate={{
              display: animate ? (open ? "flex" : "none") : "flex",
              opacity: animate ? (open ? 1 : 0) : 1,
            }}
            className="flex min-w-0 flex-col overflow-hidden leading-tight"
          >
            <span className="truncate text-xs font-medium text-[#F4F2EC]">
              Sameer Walikar
            </span>
            <span className="truncate text-[10px] text-[#8B8F98]">
              sameer@d-crypt.io
            </span>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
