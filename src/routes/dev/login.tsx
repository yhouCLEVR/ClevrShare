import { createFileRoute } from "@tanstack/react-router";
import { authClient } from "@/lib/auth-client";
import { useState } from "react";

const TEST_PASSWORD = "ClevrDev#2026!xQ9";

const TEST_ACCOUNTS = [
  {
    role: "Employee",
    email: "employee+clerk_test@clevr.dev",
    name: "Test Employee",
    description: "Default role. Browse, read, engage, bookmark.",
    color: "bg-blue-50 border-blue-200 hover:border-blue-400",
    badge: "bg-blue-100 text-blue-800",
  },
  {
    role: "Content Creator",
    email: "creator+clerk_test@clevr.dev",
    name: "Test Creator",
    description: "Create/edit articles, review submissions, creator analytics.",
    color: "bg-purple-50 border-purple-200 hover:border-purple-400",
    badge: "bg-purple-100 text-purple-800",
  },
  {
    role: "Manager",
    email: "manager+clerk_test@clevr.dev",
    name: "Test Manager",
    description: "Team analytics dashboard, all employee permissions.",
    color: "bg-amber-50 border-amber-200 hover:border-amber-400",
    badge: "bg-amber-100 text-amber-800",
  },
  {
    role: "Admin",
    email: "admin+clerk_test@clevr.dev",
    name: "Test Admin",
    description: "Full access: user management, domains, teams, newsletters.",
    color: "bg-red-50 border-red-200 hover:border-red-400",
    badge: "bg-red-100 text-red-800",
  },
];

export const Route = createFileRoute("/dev/login")({ component: DevLoginPage });

function DevLoginPage() {
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const handleSignIn = async (email: string, name: string) => {
    setLoading(email);
    setError(null);
    setStatus(null);

    setStatus("Signing in...");
    const { error: signInError } = await authClient.signIn.email({ email, password: TEST_PASSWORD });

    if (!signInError) {
      window.location.href = "/dashboard";
      return;
    }

    // Account doesn't exist yet — create it
    setStatus("Account not found. Creating...");
    const { error: signUpError } = await authClient.signUp.email({ email, password: TEST_PASSWORD, name });

    if (signUpError) {
      setError(`Failed to create account: ${signUpError.message ?? String(signUpError)}`);
      setLoading(null);
      setStatus(null);
      return;
    }

    setStatus("Account created! Redirecting...");
    window.location.href = "/dashboard";
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-8">
      <div className="max-w-2xl w-full space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-gray-900">Dev Test Accounts</h1>
          <p className="text-gray-500">
            One-click sign-in with pre-configured roles. Accounts are auto-created on first click.
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">{error}</div>
        )}
        {status && !error && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-700 text-center">{status}</div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {TEST_ACCOUNTS.map((account) => (
            <button
              key={account.email}
              onClick={() => handleSignIn(account.email, account.name)}
              disabled={loading !== null}
              className={`relative border-2 rounded-xl p-6 text-left transition-all ${account.color} ${
                loading === account.email ? "opacity-70" : ""
              } ${loading !== null && loading !== account.email ? "opacity-40" : ""} disabled:cursor-not-allowed`}
            >
              <span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-full ${account.badge}`}>
                {account.role}
              </span>
              <p className="mt-3 text-sm text-gray-600">{account.description}</p>
              <p className="mt-2 text-xs font-mono text-gray-400">{account.email}</p>
              {loading === account.email && (
                <div className="absolute inset-0 flex items-center justify-center bg-white/50 rounded-xl">
                  <div className="h-5 w-5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
                </div>
              )}
            </button>
          ))}
        </div>

        <p className="text-center text-xs text-gray-400">
          Roles are auto-assigned on first sign-up via the provisionUser callback.
        </p>
      </div>
    </div>
  );
}
