"use client";

import { useState, useCallback } from "react";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { FeedbackWidget } from "./feedback-widget";
import { cn } from "@/lib/utils";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleSidebar = useCallback(() => {
    setCollapsed((prev) => !prev);
  }, []);

  const toggleMobile = useCallback(() => {
    setMobileOpen((prev) => !prev);
  }, []);

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar - hidden on mobile unless mobileOpen */}
      <div
        className={cn(
          "lg:block",
          mobileOpen ? "block" : "hidden"
        )}
      >
        <Sidebar collapsed={collapsed} onToggle={toggleSidebar} />
      </div>

      {/* Main content area */}
      <div
        className={cn(
          "transition-all duration-200",
          collapsed ? "lg:pl-sidebar-collapsed" : "lg:pl-sidebar"
        )}
      >
        <Topbar onMenuToggle={toggleMobile} />

        <main id="main-content" tabIndex={-1} className="p-4 sm:p-6">
          {children}
        </main>
      </div>

      {/* GEN-01: Persistent feedback widget */}
      <FeedbackWidget />
    </div>
  );
}
