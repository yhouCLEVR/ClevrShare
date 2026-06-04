import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Menu, LogOut, User } from "lucide-react";
import { GlobalSearch } from "@/components/search/global-search";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { authClient } from "@/lib/auth-client";

interface TopbarProps {
  onMenuToggle: () => void;
}

export function Topbar({ onMenuToggle }: TopbarProps) {
  const user = useQuery(api.users.getCurrentUser);

  const handleSignOut = () => {
    void authClient.signOut().then(() => {
      window.location.href = "/";
    });
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-white px-4 sm:px-6">
      {/* Mobile menu button */}
      <button
        onClick={onMenuToggle}
        className="lg:hidden p-2 rounded-md hover:bg-clevr-light-gray text-clevr-dark-navy transition-colors"
        aria-label="Toggle menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Search */}
      <GlobalSearch className="flex-1 max-w-md" />

      <div className="flex items-center gap-3">
        {/* Notifications */}
        <NotificationBell />

        {/* User menu */}
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-clevr-teal-blue text-clevr-dark-navy text-xs font-medium">
            {user?.name
              ? user.name.charAt(0).toUpperCase()
              : user?.email
                ? user.email.charAt(0).toUpperCase()
                : <User className="h-4 w-4" />}
          </div>
          <span className="hidden sm:inline text-sm text-clevr-cool-gray">
            {user?.name || user?.email || "User"}
          </span>
          <button
            onClick={handleSignOut}
            className="p-2 rounded-md text-clevr-cool-gray hover:bg-clevr-light-gray hover:text-clevr-dark-navy transition-colors"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
