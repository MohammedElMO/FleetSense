"use client";

import { FlaskConical, Gauge } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { StatusBadge } from "@/design-system/components/status-badge";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { labFeatures } from "@/lab/registry";

/** App shell: sidebar navigation fed by the Lab feature registry. */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className="px-4 py-4">
          <Link href="/lab" className="flex items-center gap-2 font-semibold text-sidebar-primary">
            <Gauge className="h-5 w-5" />
            FleetSense <span className="text-muted-foreground font-normal">Model Lab</span>
          </Link>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>AI features</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {labFeatures.map((feature) => (
                  <SidebarMenuItem key={feature.id}>
                    <SidebarMenuButton asChild isActive={pathname === feature.route}>
                      <Link href={feature.route}>
                        <FlaskConical className="h-4 w-4" />
                        <span className="flex-1 truncate">{feature.name}</span>
                        <StatusBadge variant={feature.status} />
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          <SidebarGroup>
            <SidebarGroupLabel>Reference</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={pathname === "/lab/design-system"}>
                    <Link href="/lab/design-system">
                      <span className="flex-1 truncate">Design system</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <header className="flex h-12 items-center gap-2 border-b px-4 md:hidden">
          <SidebarTrigger />
          <span className="font-medium">FleetSense Model Lab</span>
        </header>
        <main className="flex-1 p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
