import { Link, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { NAV_ITEMS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import {
  Home,
  Compass,
  Bookmark,
  FolderOpen,
  Trophy,
  User,
  PenTool,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  FileText,
  GraduationCap,
  Clock,
  ClipboardList,
  ClipboardCheck,
  Hash,
} from "lucide-react";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Home,
  Compass,
  Bookmark,
  FolderOpen,
  Trophy,
  User,
  PenTool,
  BarChart3,
  Settings,
  FileText,
  GraduationCap,
  Clock,
  ClipboardList,
  ClipboardCheck,
};

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

/**
 * F-01: Group domain names by the text before the first `/`.
 * Domains without `/` appear as top-level items.
 */
function groupDomainsByCategory(
  items: { label: string; href: string }[]
): { groupName: string | null; items: { label: string; href: string; shortLabel: string }[] }[] {
  const groups = new Map<string | null, { label: string; href: string; shortLabel: string }[]>();

  for (const item of items) {
    const slashIdx = item.label.indexOf("/");
    if (slashIdx > 0) {
      const groupName = item.label.substring(0, slashIdx).trim();
      const shortLabel = item.label.substring(slashIdx + 1).trim();
      if (!groups.has(groupName)) {
        groups.set(groupName, []);
      }
      groups.get(groupName)!.push({ ...item, shortLabel });
    } else {
      // Top-level item (no slash), use null as group key
      if (!groups.has(null)) {
        groups.set(null, []);
      }
      groups.get(null)!.push({ ...item, shortLabel: item.label });
    }
  }

  const result: { groupName: string | null; items: { label: string; href: string; shortLabel: string }[] }[] = [];

  // Top-level items first
  const topLevel = groups.get(null);
  if (topLevel) {
    result.push({ groupName: null, items: topLevel });
  }

  // Then grouped items
  for (const [groupName, groupItems] of groups) {
    if (groupName !== null) {
      result.push({ groupName, items: groupItems });
    }
  }

  return result;
}

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const user = useQuery(api.users.getCurrentUser);

  // F-01: Track collapsed category groups in sidebar
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());

  const toggleGroup = (groupName: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupName)) {
        next.delete(groupName);
      } else {
        next.add(groupName);
      }
      return next;
    });
  };

  // BKM-02: Unread bookmark count for badge
  const unreadBookmarkCount = useQuery(
    api.bookmarks.getUnreadCount,
    user ? {} : "skip"
  );

  // EXP-07: Subscribed domains for sidebar navigation
  const subscriptions = useQuery(
    api.subscriptions.getUserSubscriptions,
    user ? {} : "skip"
  );
  const domains = useQuery(api.domains.list);

  // Build list of subscribed domain links
  const subscribedDomainItems = (() => {
    if (!subscriptions || !domains) return [];
    const domainSubs = subscriptions.filter(
      (s: { targetType: string }) => s.targetType === "domain"
    );
    if (domainSubs.length === 0) return [];

    const domainMap = new Map<string, { name: string; slug: string }>();
    for (const d of domains as { _id: string; name: string; slug: string }[]) {
      domainMap.set(d._id, { name: d.name, slug: d.slug });
    }

    return domainSubs
      .map((s: { targetId: string; targetName: string }) => {
        const domain = domainMap.get(s.targetId);
        if (!domain) return null;
        return {
          label: domain.name,
          href: `/domains/${domain.slug}`,
        };
      })
      .filter((item: { label: string; href: string } | null): item is { label: string; href: string } => item !== null);
  })();

  // F-01: Group subscribed domains by category
  const groupedSubscribedDomains = groupDomainsByCategory(subscribedDomainItems);

  const userRoles = user?.roles ?? ["employee"];

  const navSections: { title?: string; items: ReadonlyArray<{ readonly label: string; readonly href: string; readonly icon: string }> }[] = [
    { items: NAV_ITEMS.all },
  ];

  if (userRoles.includes("contentCreator")) {
    navSections.push({ title: "Creator", items: NAV_ITEMS.contentCreator });
  }
  if (userRoles.includes("manager")) {
    navSections.push({ title: "Manager", items: NAV_ITEMS.manager });
  }
  if (userRoles.includes("admin")) {
    navSections.push({ title: "Admin", items: NAV_ITEMS.admin });
  }

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-40 flex flex-col bg-sidebar-bg text-sidebar-text shadow-sidebar transition-all duration-200",
        collapsed ? "w-sidebar-collapsed" : "w-sidebar"
      )}
    >
      {/* Logo */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-sidebar-border flex-shrink-0">
        {!collapsed && (
          <Link to="/dashboard" className="flex items-center gap-2">
            <span className="text-heading-md text-white font-bold tracking-tight">
              CLEVR
            </span>
          </Link>
        )}
        <button
          onClick={onToggle}
          className="p-1.5 rounded-md hover:bg-sidebar-bg-hover text-sidebar-text-muted hover:text-white transition-colors"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <ChevronRight className="h-5 w-5" />
          ) : (
            <ChevronLeft className="h-5 w-5" />
          )}
        </button>
      </div>

      {/* B-05: Single scrollable navigation area - no nested scrollbars */}
      <nav className="flex-1 min-h-0 overflow-y-auto py-4 px-2 space-y-6">
        {navSections.map((section, sectionIdx) => (
          <div key={sectionIdx}>
            {section.title && !collapsed && (
              <p className="px-3 mb-2 text-tiny uppercase tracking-wider text-sidebar-text-muted">
                {section.title}
              </p>
            )}
            <ul className="space-y-1">
              {section.items.map((item) => {
                const Icon = ICON_MAP[item.icon];
                const isActive = pathname === item.href;

                // BKM-02: Show unread count badge on Bookmarks nav item
                const isBookmarks = item.href === "/bookmarks";
                const badgeCount = isBookmarks ? (unreadBookmarkCount ?? 0) : 0;

                return (
                  <li key={item.href}>
                    <Link
                      to={item.href}
                      className={cn(
                        "flex items-center gap-3 rounded-md px-3 py-2 text-body-sm transition-colors",
                        isActive
                          ? "bg-sidebar-bg-hover text-sidebar-active font-medium"
                          : "text-sidebar-text-muted hover:bg-sidebar-bg-hover hover:text-white"
                      )}
                      title={collapsed ? item.label : undefined}
                    >
                      <div className="relative flex-shrink-0">
                        {Icon && (
                          <Icon
                            className={cn(
                              "h-5 w-5",
                              isActive
                                ? "text-sidebar-active"
                                : "text-sidebar-text-muted"
                            )}
                          />
                        )}
                        {badgeCount > 0 && (
                          <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 flex items-center justify-center rounded-full bg-clevr-coral-pink text-white text-[10px] font-bold px-1 leading-none">
                            {badgeCount > 99 ? "99+" : badgeCount}
                          </span>
                        )}
                      </div>
                      {!collapsed && <span>{item.label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}

        {/* EXP-07 + F-01: Subscribed Categories grouped by main category */}
        {subscribedDomainItems.length > 0 && (
          <div>
            {!collapsed && (
              <p className="px-3 mb-2 text-tiny uppercase tracking-wider text-sidebar-text-muted">
                My Categories
              </p>
            )}
            <ul className="space-y-1">
              {groupedSubscribedDomains.map((group) => {
                if (group.groupName === null) {
                  // Top-level items (no slash in name)
                  return group.items.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                      <li key={item.href}>
                        <Link
                          to={item.href}
                          className={cn(
                            "flex items-center gap-3 rounded-md px-3 py-2 text-body-sm transition-colors",
                            isActive
                              ? "bg-sidebar-bg-hover text-sidebar-active font-medium"
                              : "text-sidebar-text-muted hover:bg-sidebar-bg-hover hover:text-white"
                          )}
                          title={collapsed ? item.label : undefined}
                        >
                          <Hash
                            className={cn(
                              "h-4 w-4 flex-shrink-0",
                              isActive
                                ? "text-sidebar-active"
                                : "text-sidebar-text-muted"
                            )}
                          />
                          {!collapsed && (
                            <span className="truncate">{item.shortLabel}</span>
                          )}
                        </Link>
                      </li>
                    );
                  });
                }

                // Grouped items (has slash in name) - collapsible
                const isGroupCollapsed = collapsedGroups.has(group.groupName!);
                const hasActiveChild = group.items.some((item) => pathname === item.href);

                return (
                  <li key={`group-${group.groupName}`}>
                    {!collapsed ? (
                      <>
                        <button
                          onClick={() => toggleGroup(group.groupName!)}
                          className={cn(
                            "flex items-center gap-3 rounded-md px-3 py-2 text-body-sm transition-colors w-full text-left",
                            hasActiveChild
                              ? "text-sidebar-active font-medium"
                              : "text-sidebar-text-muted hover:bg-sidebar-bg-hover hover:text-white"
                          )}
                        >
                          <Hash
                            className={cn(
                              "h-4 w-4 flex-shrink-0",
                              hasActiveChild
                                ? "text-sidebar-active"
                                : "text-sidebar-text-muted"
                            )}
                          />
                          <span className="truncate flex-1">{group.groupName}</span>
                          <ChevronDown
                            className={cn(
                              "h-3 w-3 flex-shrink-0 transition-transform",
                              isGroupCollapsed ? "-rotate-90" : ""
                            )}
                          />
                        </button>
                        {!isGroupCollapsed && (
                          <ul className="ml-4 space-y-0.5">
                            {group.items.map((item) => {
                              const isActive = pathname === item.href;
                              return (
                                <li key={item.href}>
                                  <Link
                                    to={item.href}
                                    className={cn(
                                      "flex items-center gap-2 rounded-md px-3 py-1.5 text-body-sm transition-colors",
                                      isActive
                                        ? "bg-sidebar-bg-hover text-sidebar-active font-medium"
                                        : "text-sidebar-text-muted hover:bg-sidebar-bg-hover hover:text-white"
                                    )}
                                  >
                                    <span className="truncate">{item.shortLabel}</span>
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </>
                    ) : (
                      // When collapsed, show only first item as representative
                      group.items.map((item) => {
                        const isActive = pathname === item.href;
                        return (
                          <Link
                            key={item.href}
                            to={item.href}
                            className={cn(
                              "flex items-center justify-center rounded-md px-3 py-2 text-body-sm transition-colors",
                              isActive
                                ? "bg-sidebar-bg-hover text-sidebar-active font-medium"
                                : "text-sidebar-text-muted hover:bg-sidebar-bg-hover hover:text-white"
                            )}
                            title={item.label}
                          >
                            <Hash
                              className={cn(
                                "h-4 w-4 flex-shrink-0",
                                isActive
                                  ? "text-sidebar-active"
                                  : "text-sidebar-text-muted"
                              )}
                            />
                          </Link>
                        );
                      })
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </nav>

      {/* Bottom section */}
      {!collapsed && (
        <div className="border-t border-sidebar-border px-4 py-3 flex-shrink-0">
          <p className="text-tiny text-sidebar-text-muted">
            CLEVR Knowledge Hub
          </p>
        </div>
      )}
    </aside>
  );
}
