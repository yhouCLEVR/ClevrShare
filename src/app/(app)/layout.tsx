"use client";

import { useEffect, useRef } from "react";
import { useQuery } from "convex/react";
import { useConvexAuth } from "convex/react";
import { useRouter } from "next/navigation";
import { api } from "../../../convex/_generated/api";
import { AppShell } from "@/components/layout/app-shell";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const router = useRouter();
  const wasAuthenticated = useRef(false);
  const user = useQuery(
    api.users.getCurrentUser,
    isAuthenticated ? {} : "skip"
  );

  useEffect(() => {
    if (isAuthenticated) {
      wasAuthenticated.current = true;
    }
  }, [isAuthenticated]);

  useEffect(() => {
    // Only redirect to sign-in if we were never authenticated in this session.
    // This prevents a race where the token is briefly unavailable during refresh.
    if (!isLoading && !isAuthenticated && !wasAuthenticated.current) {
      router.replace("/sign-in");
    }
  }, [isLoading, isAuthenticated, router]);

  // Wait for auth AND user record to exist before rendering AppShell.
  // AppShell contains the topbar (with NotificationBell) which fires auth-required queries.
  if (isLoading || !isAuthenticated || user === undefined || user === null) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-clevr-teal-blue border-t-transparent" />
      </div>
    );
  }

  return <AppShell>{children}</AppShell>;
}
