"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sidebar,
  SidebarBody,
} from "@/components/ui/sidebar-primitive";
import { AppSidebar } from "@/components/dashboard/app-sidebar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

const ROUTE_TITLES: Record<string, string> = {
  "/dashboard": "Overview",
  "/dashboard/secure-prompt": "Secure Prompt",
  "/dashboard/secure-dataset": "Secure Dataset",
  "/dashboard/quick-share": "Quick Share",
  "/dashboard/settings": "Settings",
  "/dashboard/logout": "Log out",
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const currentSection = ROUTE_TITLES[pathname] ?? "Overview";
  const isRootDashboard = pathname === "/dashboard";

  return (
    <Sidebar>
      <div className="flex h-screen w-screen overflow-hidden bg-bg text-text-primary">
        {/* Sidebar Body containing the AppSidebar */}
        <SidebarBody className="justify-between">
          <AppSidebar />
        </SidebarBody>

        {/* Content area to the right: takes remaining width, scrollable independently */}
        <div className="flex flex-1 flex-col overflow-y-auto bg-bg">
          {/* Slim top bar inside the content area containing only a Breadcrumb */}
          <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center border-b border-hairline bg-bg/80 px-6 backdrop-blur-md">
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  {isRootDashboard ? (
                    <BreadcrumbPage className="font-medium text-text-primary">
                      Dashboard
                    </BreadcrumbPage>
                  ) : (
                    <BreadcrumbLink render={<Link href="/dashboard">Dashboard</Link>} />
                  )}
                </BreadcrumbItem>
                {!isRootDashboard && (
                  <>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbPage className="font-medium text-text-primary">
                        {currentSection}
                      </BreadcrumbPage>
                    </BreadcrumbItem>
                  </>
                )}
              </BreadcrumbList>
            </Breadcrumb>
          </header>

          {/* Main page content area */}
          <main className="flex-1 p-6 md:p-8 lg:p-10">
            <div className="mx-auto max-w-6xl w-full">
              {children}
            </div>
          </main>
        </div>
      </div>
    </Sidebar>
  );
}
