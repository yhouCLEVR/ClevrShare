/// <reference types="vite/client" />
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRouteWithContext,
} from "@tanstack/react-router";
import * as React from "react";
import { createServerFn } from "@tanstack/react-start";
import { ConvexBetterAuthProvider } from "@convex-dev/better-auth/react";
import type { ConvexQueryClient } from "@convex-dev/react-query";
import type { QueryClient } from "@tanstack/react-query";
import appCss from "@/styles/globals.css?url";
import { authClient } from "@/lib/auth-client";
import { getToken } from "@/lib/auth-server";
import { ThemeProvider } from "@/components/providers";
import { Toaster } from "@/components/ui/toaster";

const getAuth = createServerFn({ method: "GET" }).handler(async () => {
  return await getToken();
});

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient;
  convexQueryClient: ConvexQueryClient;
}>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "CLEVR Knowledge Hub" },
      {
        name: "description",
        content: "Build Tomorrow Together - A knowledge sharing platform for teams.",
      },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico" },
    ],
  }),
  beforeLoad: async (ctx) => {
    try {
      const token = await getAuth();
      if (token) {
        ctx.context.convexQueryClient.serverHttpClient?.setAuth(token);
      }
      return { isAuthenticated: !!token, token };
    } catch {
      return { isAuthenticated: false, token: undefined };
    }
  },
  ssr: true,
  component: RootComponent,
  notFoundComponent: NotFoundPage,
});

function RootComponent() {
  const context = Route.useRouteContext();
  return (
    <ConvexBetterAuthProvider
      client={context.convexQueryClient.convexClient}
      authClient={authClient}
      initialToken={context.token}
    >
      <RootDocument>
        <ThemeProvider>
          <Outlet />
          <Toaster />
        </ThemeProvider>
      </RootDocument>
    </ConvexBetterAuthProvider>
  );
}

function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background gap-4">
      <h1 className="text-4xl font-bold text-clevr-dark-navy">404</h1>
      <p className="text-muted-foreground">Page not found.</p>
      <a href="/dashboard" className="text-sm text-clevr-teal-blue hover:underline">
        Go to Dashboard
      </a>
    </div>
  );
}

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:bg-clevr-dark-navy focus:text-white focus:rounded-md focus:font-medium"
        >
          Skip to main content
        </a>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
