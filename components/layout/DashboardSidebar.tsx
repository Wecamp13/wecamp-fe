"use client";

import { useCallback, useState } from "react";
import { ChevronRight, PawPrint } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import Link from "next/link";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { isNavigationItemActive } from "@/lib/navigation";
import { SidebarUserMenu } from "./SidebarUserMenu";

export type DashboardNavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  items?: DashboardNavItem[];
};

export interface DashboardSidebarProps {
  navMain: DashboardNavItem[];
  homeHref: string;
  portalLabel: string;
  user?: {
    name?: string | null;
    email?: string | null;
  };
}

const activeTopLevelClass =
  "data-active:bg-[#F7E6EB] data-active:text-[#853653] data-active:font-bold data-active:shadow-sm data-active:[&>svg]:text-[#853653]";

const activeSubItemClass =
  "data-active:bg-[#F7E6EB] data-active:text-[#853653] data-active:font-bold data-active:shadow-sm data-active:[&>svg]:text-[#853653]";

const submenuContainerClass = cn(
  "mt-1 ml-3.5 mr-0 w-[calc(100%-0.875rem)] gap-0.5 pr-0",
  "animate-in fade-in-0 slide-in-from-top-1 duration-200 motion-reduce:animate-none"
);

function panelIdFor(item: DashboardNavItem): string {
  return `ps-${String(item.href).replace(/[^a-zA-Z0-9]/g, "-")}-${String(
    item.title
  ).replace(/[^a-zA-Z0-9]/g, "-")}`;
}

function DirectNavItem({
  item,
  isActive,
}: {
  item: DashboardNavItem;
  isActive: boolean;
}) {
  const { isMobile, setOpenMobile } = useSidebar();

  const handleNavigate = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  const Icon = item.icon;

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        tooltip={item.title}
        render={<Link href={item.href} />}
        isActive={isActive}
        aria-current={isActive ? "page" : undefined}
        onClick={handleNavigate}
        className={cn(
          "relative h-9 px-2.5 text-white/90 transition-colors duration-200",
          "hover:bg-[#A94D70] hover:text-white",
          activeTopLevelClass
        )}
      >
        {isActive && (
          <span
            aria-hidden="true"
            className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-[#F7E6EB]"
          />
        )}

        <Icon />
        <span className="min-w-0 flex-1 truncate">{item.title}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function SubNavItem({
  item,
  depth,
}: {
  item: DashboardNavItem;
  depth: number;
}) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();
  const panelId = panelIdFor(item);

  const isActive = isNavigationItemActive(item.href, pathname);
  const hasChildren = Boolean(item.items?.length);

  const handleNavigate = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  if (!hasChildren) {
    const Icon = item.icon;

    return (
      <SidebarMenuSubItem>
        <SidebarMenuSubButton
          render={<Link href={item.href} />}
          isActive={isActive}
          aria-current={isActive ? "page" : undefined}
          onClick={handleNavigate}
          className={cn(
            "relative h-8 w-full max-w-full px-2.5 text-white/90 transition-colors duration-200",
            "hover:bg-[#A94D70] hover:text-white",
            depth > 1 && "text-[13px]",
            activeSubItemClass
          )}
        >
          {isActive && (
            <span
              aria-hidden="true"
              className="absolute inset-y-1.5 left-0 w-[3px] rounded-r-full bg-[#853653]"
            />
          )}

          <Icon />
          <span className="min-w-0 flex-1 truncate">{item.title}</span>
        </SidebarMenuSubButton>
      </SidebarMenuSubItem>
    );
  }

  const isGroupActive =
    isNavigationItemActive(item.href, pathname) ||
    (item.items ?? []).some((child) =>
      isNavigationItemActive(child.href, pathname)
    );

  return (
    <NestedSubNavGroup
      item={item}
      depth={depth}
      isGroupActive={isGroupActive}
      panelId={panelId}
    />
  );
}

function NestedSubNavGroup({
  item,
  depth,
  isGroupActive,
  panelId,
}: {
  item: DashboardNavItem;
  depth: number;
  isGroupActive: boolean;
  panelId: string;
}) {
  const [manuallyClosed, setManuallyClosed] = useState(false);

  // const open = isGroupActive || !manuallyClosed;
  const open = !manuallyClosed;
  const Icon = item.icon;

  const handleToggle = () => {
    setManuallyClosed((prev) => !prev);
  };

  return (
    <SidebarMenuSubItem>
      <SidebarMenuSubButton
        render={<button type="button" />}
        isActive={false}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={handleToggle}
        className={cn(
          "h-8 w-full max-w-full px-2.5 font-medium transition-colors duration-200",
          "hover:bg-[#A94D70] hover:text-white",
          isGroupActive
            ? "bg-[#F7E6EB] text-[#853653] font-bold [&>svg]:text-[#853653]"
            : open
            ? "bg-white/15 text-white"
            : "text-white/90",
          depth > 1 && "text-[13px]"
        )}
      >
        <Icon />
        <span className="min-w-0 flex-1 truncate">{item.title}</span>

        <ChevronRight
          className={cn(
            "ml-auto shrink-0 text-white/75 transition-transform duration-200",
            open && "rotate-90"
          )}
        />
      </SidebarMenuSubButton>

      {open && item.items && (
        <SidebarMenuSub id={panelId} className={submenuContainerClass}>
          {item.items.map((child, index) => (
            <SubNavItem
              key={`${child.title}-${child.href}-${index}`}
              item={child}
              depth={depth + 1}
            />
          ))}
        </SidebarMenuSub>
      )}
    </SidebarMenuSubItem>
  );
}

function CollapsibleNavItem({ item }: { item: DashboardNavItem }) {
  const pathname = usePathname();
  const { state, setOpen, isMobile } = useSidebar();
  const panelId = panelIdFor(item);

  const hasActive = (item.items ?? []).some((child) => {
    const isChildActive = isNavigationItemActive(child.href, pathname);

    const isNestedActive = (child.items ?? []).some((nested) =>
      isNavigationItemActive(nested.href, pathname)
    );

    return isChildActive || isNestedActive;
  });

  const isGroupActive =
    isNavigationItemActive(item.href, pathname) || hasActive;

  const [closedKeys, setClosedKeys] = useState<Set<string>>(new Set());
  // const open = isGroupActive || !closedKeys.has(item.href);
  const open = !closedKeys.has(item.href);

  const handleToggle = () => {
    if (state === "collapsed" && !isMobile) {
      setOpen(true);
      return;
    }

    setClosedKeys((prev) => {
      const next = new Set(prev);

      if (next.has(item.href)) {
        next.delete(item.href);
      } else {
        next.add(item.href);
      }

      return next;
    });
  };

  const Icon = item.icon;

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        tooltip={item.title}
        isActive={false}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={handleToggle}
        className={cn(
          "relative h-9 px-2.5 font-medium transition-colors duration-200 cursor-pointer",
          "hover:bg-[#A94D70] hover:text-white",
          isGroupActive
            ? "bg-[#F7E6EB] font-bold text-[#853653] shadow-sm [&>svg]:text-[#853653]"
            : open
            ? "bg-white/15 text-white"
            : "text-white/90"
        )}
      >
        {isGroupActive && (
          <span
            aria-hidden="true"
            className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-[#853653]"
          />
        )}

        <Icon />
        <span className="min-w-0 flex-1 truncate">{item.title}</span>

        <ChevronRight
          className={cn(
            "ml-auto shrink-0 text-white/70 transition-transform duration-200",
            open && "rotate-90"
          )}
        />
      </SidebarMenuButton>

      {open && item.items && (
        <SidebarMenuSub id={panelId} className={submenuContainerClass}>
          {item.items.map((subItem, index) => (
            <SubNavItem
              key={`${subItem.title}-${subItem.href}-${index}`}
              item={subItem}
              depth={1}
            />
          ))}
        </SidebarMenuSub>
      )}
    </SidebarMenuItem>
  );
}

export function DashboardSidebar({
  navMain,
  homeHref,
  portalLabel,
  user,
}: DashboardSidebarProps) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();

  const handleNavigate = useCallback(() => {
    if (isMobile) {
      setOpenMobile(false);
    }
  }, [isMobile, setOpenMobile]);

  return (
    <Sidebar
      variant="sidebar"
      collapsible="icon"
      className="border-r border-white/15 bg-sidebar text-white"
    >
      <SidebarHeader className="border-b border-white/15 px-3 py-3 group-data-[collapsible=icon]:p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              tooltip={portalLabel}
              render={<Link href={homeHref} />}
              onClick={handleNavigate}
              className="text-white hover:bg-white/10 hover:text-white"
            >
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15 text-white shadow-sm group-data-[collapsible=icon]:size-8">
                <PawPrint className="size-[18px]" />
              </div>

              <div className="grid min-w-0 flex-1 text-left leading-tight">
                <div className="flex items-center gap-0 text-[15px] font-bold tracking-tight">
                  <span className="text-[#f7f0f3]">Pet</span>
                  <span className="text-[#f3c6d5]">Care</span>
                </div>

                <span className="truncate text-[11px] font-medium uppercase tracking-[0.08em] text-white/75">
                  {portalLabel}
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup className="px-3 py-2 group-data-[collapsible=icon]:px-2">
          <SidebarGroupLabel className="px-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/70">
            Main Menu
          </SidebarGroupLabel>

          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {navMain.map((group, index) => {
                const items = group.items;
                const hasItems = Boolean(items?.length);

                // preserve the original single-child group behavior
                if (hasItems && items!.length === 1) {
                  const item = items![0];

                  return (
                    <DirectNavItem
                      key={`${group.title}-${item.href}-${index}`}
                      item={item}
                      isActive={isNavigationItemActive(item.href, pathname)}
                    />
                  );
                }

                // direct nav item w/o children
                if (!hasItems) {
                  return (
                    <DirectNavItem
                      key={`${group.title}-${group.href}-${index}`}
                      item={group}
                      isActive={isNavigationItemActive(group.href, pathname)}
                    />
                  );
                }

                // preserve the original collapsible group org
                return (
                  <CollapsibleNavItem
                    key={`${group.title}-${group.href}-${index}`}
                    item={group}
                  />
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-white/15 p-2">
        <SidebarUserMenu user={user} />
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
