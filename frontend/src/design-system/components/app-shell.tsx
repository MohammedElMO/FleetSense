"use client";

import {
  Banknote,
  BrainCircuit,
  Calendar,
  Car,
  ChevronRight,
  Database,
  Gauge,
  LayoutDashboard,
  Palette,
  Settings,
  Shuffle,
  Target,
  TrendingDown,
  Users,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  type FeatureGroup,
  type FeatureKind,
  featureGroups,
  labFeatures,
} from "@/lab/registry";

/* ── Feature kind icons (sub-menu size) ── */
const KIND_ICON: Record<FeatureKind, ReactNode> = {
  ml:           <BrainCircuit  className="h-3.5 w-3.5 shrink-0" />,
  stats:        <TrendingDown  className="h-3.5 w-3.5 shrink-0" />,
  finance:      <Banknote      className="h-3.5 w-3.5 shrink-0" />,
  simulation:   <Shuffle       className="h-3.5 w-3.5 shrink-0" />,
  optimization: <Target        className="h-3.5 w-3.5 shrink-0" />,
  bigdata:      <Database      className="h-3.5 w-3.5 shrink-0" />,
};

/* ── Workspace placeholder nav items ── */
interface WorkspaceItem {
  id:    string;
  label: string;
  icon:  LucideIcon;
  route?: string;   // undefined = placeholder / coming soon
}

const WORKSPACE_ITEMS: WorkspaceItem[] = [
  { id: "overview",     label: "Overview",     icon: LayoutDashboard, route: "/lab" },
  { id: "reservations", label: "Reservations", icon: Calendar },
  { id: "fleet",        label: "Fleet",        icon: Car },
  { id: "customers",    label: "Customers",    icon: Users },
  { id: "maintenance",  label: "Maintenance",  icon: Wrench },
];

/* ── AI groups that have collapsible sub-nav ── */
const AI_GROUPS: FeatureGroup[] = ["valuation", "market", "fleet"];

/* ── Shared nav-item class builder ── */
function navItemCls(active: boolean, disabled = false) {
  return [
    "flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition-colors",
    active
      ? "bg-[--fs-accent-soft] text-[--fs-accent-strong] font-semibold"
      : disabled
        ? "text-[--fs-text-muted] cursor-default"
        : "text-[--fs-text-secondary] hover:bg-[--fs-surface-hover] hover:text-[--fs-text]",
  ].join(" ");
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  /* Auto-open the group that contains the active route */
  const activeFeature = labFeatures.find((f) => f.route === pathname);
  const [openGroups, setOpenGroups] = useState<Set<FeatureGroup>>(() => {
    const init = new Set<FeatureGroup>(["valuation"]);
    if (activeFeature?.group && activeFeature.group !== "platform") {
      init.add(activeFeature.group);
    }
    return init;
  });

  const toggleGroup = (id: FeatureGroup) =>
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });

  return (
    <SidebarProvider>
      {/* ── Sidebar ── */}
      <Sidebar className="border-r border-[--fs-border] bg-[--fs-sidebar]">

        {/* Brand */}
        <SidebarHeader className="px-4 py-4 border-b border-[--fs-border]">
          <Link href="/lab" className="flex items-center gap-2.5 select-none">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[--fs-primary] text-white">
              <Gauge className="h-4.5 w-4.5" />
            </span>
            <div className="leading-tight">
              <p
                className="text-[14px] font-bold tracking-tight text-[--fs-text]"
                style={{ fontFamily: "var(--fs-font-heading)" }}
              >
                FleetSense
              </p>
              <p className="text-[11px] text-[--fs-text-muted] font-medium">
                Rental Intelligence
              </p>
            </div>
          </Link>
        </SidebarHeader>

        <SidebarContent className="px-3 py-3 space-y-1 overflow-y-auto">

          {/* ── Workspace ── */}
          <SidebarGroup className="p-0">
            <SidebarGroupLabel className="text-[10px] font-bold uppercase tracking-widest text-[--fs-text-muted] px-2.5 pb-1 pt-2">
              Workspace
            </SidebarGroupLabel>
            <SidebarMenu className="gap-0.5">
              {WORKSPACE_ITEMS.map((item) => {
                const isActive   = item.route ? pathname === item.route : false;
                const isDisabled = !item.route;
                return (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      asChild={!isDisabled}
                      isActive={isActive}
                      className={navItemCls(isActive, isDisabled)}
                    >
                      {isDisabled ? (
                        <span className="flex flex-1 items-center gap-2.5">
                          <item.icon className="h-4 w-4 shrink-0 text-[--fs-text-muted]" />
                          <span className="flex-1">{item.label}</span>
                          <span className="text-[10px] font-medium text-[--fs-text-muted] bg-[--fs-surface-subtle] rounded-full px-1.5 py-0.5 leading-none">
                            Soon
                          </span>
                        </span>
                      ) : (
                        <Link href={item.route!} className="flex flex-1 items-center gap-2.5">
                          <item.icon
                            className={`h-4 w-4 shrink-0 ${
                              isActive ? "text-[--fs-accent]" : "text-[--fs-text-muted]"
                            }`}
                          />
                          <span className="flex-1">{item.label}</span>
                        </Link>
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>

          {/* ── AI features (collapsible groups) ── */}
          <SidebarGroup className="p-0">
            <SidebarGroupLabel className="text-[10px] font-bold uppercase tracking-widest text-[--fs-text-muted] px-2.5 pb-1 pt-3">
              AI features
            </SidebarGroupLabel>
            <SidebarMenu className="gap-0">
              {AI_GROUPS.map((groupId) => {
                const meta      = featureGroups.find((g) => g.id === groupId)!;
                const features  = labFeatures.filter((f) => f.group === groupId);
                const isOpen    = openGroups.has(groupId);
                const liveCount = features.filter((f) => f.status === "ready").length;

                return (
                  <SidebarMenuItem key={groupId}>
                    {/* Group toggle row */}
                    <SidebarMenuButton
                      onClick={() => toggleGroup(groupId)}
                      className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-[13px] text-[--fs-text-secondary] hover:bg-[--fs-surface-hover] hover:text-[--fs-text] transition-colors cursor-pointer select-none"
                    >
                      <span className="flex-1 font-semibold">{meta.label}</span>
                      {liveCount > 0 && (
                        <span className="text-[10px] font-semibold text-[--fs-success] bg-[--fs-success-soft] rounded-full px-1.5 py-0.5 leading-none">
                          {liveCount}
                        </span>
                      )}
                      <ChevronRight
                        className={`h-3.5 w-3.5 shrink-0 text-[--fs-text-muted] transition-transform duration-150 ${
                          isOpen ? "rotate-90" : ""
                        }`}
                      />
                    </SidebarMenuButton>

                    {/* Sub-items */}
                    {isOpen && (
                      <SidebarMenuSub className="ml-3 border-l border-[--fs-border] pl-2 mt-0.5 mb-0.5 gap-0">
                        {features.map((feature) => {
                          const isActive = pathname === feature.route;
                          const isReady  = feature.status === "ready";
                          return (
                            <SidebarMenuSubItem key={feature.id}>
                              <SidebarMenuSubButton
                                asChild
                                isActive={isActive}
                                className={[
                                  "flex h-8 w-full items-center gap-2 rounded-md px-2 text-[12.5px] transition-colors",
                                  isActive
                                    ? "bg-[--fs-accent-soft] text-[--fs-accent-strong] font-semibold"
                                    : isReady
                                      ? "text-[--fs-text-secondary] hover:bg-[--fs-surface-hover] hover:text-[--fs-text]"
                                      : "text-[--fs-text-muted] hover:bg-[--fs-surface-hover]",
                                ].join(" ")}
                              >
                                <Link
                                  href={isReady ? feature.route : "#"}
                                  className={`flex flex-1 items-center gap-2 overflow-hidden ${
                                    !isReady ? "pointer-events-none" : ""
                                  }`}
                                  aria-disabled={!isReady}
                                >
                                  <span
                                    className={
                                      isActive ? "text-[--fs-accent]" : "text-[--fs-text-muted]"
                                    }
                                  >
                                    {KIND_ICON[feature.kind]}
                                  </span>
                                  <span className="flex-1 truncate">{feature.name}</span>
                                  {isReady && !isActive && (
                                    <span className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-[--fs-success]" />
                                  )}
                                  {!isReady && (
                                    <span className="ml-auto text-[10px] text-[--fs-text-muted]">
                                      Soon
                                    </span>
                                  )}
                                </Link>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          );
                        })}
                      </SidebarMenuSub>
                    )}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>

          {/* ── Platform ── */}
          <SidebarGroup className="p-0">
            <SidebarGroupLabel className="text-[10px] font-bold uppercase tracking-widest text-[--fs-text-muted] px-2.5 pb-1 pt-3">
              Platform
            </SidebarGroupLabel>
            <SidebarMenu className="gap-0.5">
              {labFeatures
                .filter((f) => f.group === "platform")
                .map((feature) => (
                  <SidebarMenuItem key={feature.id}>
                    <SidebarMenuButton
                      className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-[13px] text-[--fs-text-muted] hover:bg-[--fs-surface-hover] transition-colors cursor-default"
                    >
                      <span className="flex flex-1 items-center gap-2.5">
                        {KIND_ICON[feature.kind]}
                        <span className="flex-1 truncate">{feature.name}</span>
                        <span className="text-[10px] font-medium text-[--fs-text-muted] bg-[--fs-surface-subtle] rounded-full px-1.5 py-0.5 leading-none">
                          Soon
                        </span>
                      </span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
            </SidebarMenu>
          </SidebarGroup>

          {/* ── Reference ── */}
          <SidebarGroup className="p-0">
            <SidebarGroupLabel className="text-[10px] font-bold uppercase tracking-widest text-[--fs-text-muted] px-2.5 pb-1 pt-3">
              Reference
            </SidebarGroupLabel>
            <SidebarMenu className="gap-0.5">
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={pathname === "/lab/design-system"}
                  className={navItemCls(pathname === "/lab/design-system")}
                >
                  <Link href="/lab/design-system" className="flex flex-1 items-center gap-2.5">
                    <Palette
                      className={`h-4 w-4 shrink-0 ${
                        pathname === "/lab/design-system" ? "text-[--fs-accent]" : "text-[--fs-text-muted]"
                      }`}
                    />
                    <span>Design system</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>

        </SidebarContent>

        {/* Footer */}
        <SidebarFooter className="px-3 pb-3 border-t border-[--fs-border] pt-3">
          <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg cursor-not-allowed opacity-40 select-none">
            <Settings className="h-4 w-4 text-[--fs-text-muted]" />
            <span className="text-[13px] text-[--fs-text-muted]">Settings</span>
          </div>
        </SidebarFooter>
      </Sidebar>

      {/* ── Main canvas ── */}
      <SidebarInset className="bg-[--fs-canvas] min-h-screen">
        {/* Mobile header */}
        <header className="sticky top-0 z-10 flex h-[var(--fs-header-height)] items-center gap-3 border-b border-[--fs-border] bg-[--fs-sidebar] px-4 md:hidden">
          <SidebarTrigger className="text-[--fs-text-muted]" />
          <span
            className="text-[14px] font-bold text-[--fs-text]"
            style={{ fontFamily: "var(--fs-font-heading)" }}
          >
            FleetSense
          </span>
        </header>
        <main className="p-6 md:p-8">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
