import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { useSession } from "@/lib/auth-client";

export const Route = createFileRoute("/")({ component: HomePage });

function HomePage() {
  const { data: session } = useSession();
  const isAuthenticated = !!session;

  useEffect(() => {
    if (isAuthenticated) {
      window.location.href = "/dashboard";
    }
  }, [isAuthenticated]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-clevr-dark-navy px-6">
      <div className="text-center max-w-lg">
        <h1 className="text-heading-xl text-white tracking-tight sm:text-5xl">
          CLEVR
        </h1>
        <p className="mt-2 text-heading-sm text-clevr-teal-blue font-normal">
          Knowledge Hub
        </p>
        <p className="mt-6 text-body text-clevr-cool-gray">
          Build Tomorrow Together
        </p>

        {!isAuthenticated && (
          <>
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                to="/signin"
                className="w-full sm:w-auto rounded-md bg-clevr-teal-blue px-6 py-3 text-clevr-dark-navy font-medium hover:bg-clevr-medium-teal transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/signup"
                className="w-full sm:w-auto rounded-md border border-clevr-slate-blue px-6 py-3 text-white hover:bg-clevr-deep-teal transition-colors"
              >
                Sign Up
              </Link>
            </div>
            <Link
              to="/dev/login"
              className="mt-4 inline-block text-sm text-clevr-slate-blue hover:text-clevr-teal-blue transition-colors"
            >
              Dev Login
            </Link>
          </>
        )}

        {isAuthenticated && (
          <div className="mt-10">
            <Link
              to="/dashboard"
              className="rounded-md bg-clevr-teal-blue px-8 py-3 text-clevr-dark-navy font-medium hover:bg-clevr-medium-teal transition-colors"
            >
              Go to Dashboard
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
