import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useNavigate } from "@tanstack/react-router";
import { useSession } from "@/lib/auth-client";
import type { Id } from "@/convex/_generated/dataModel";

function relativeTime(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "yesterday";
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString();
}

interface NotificationListProps {
  limit?: number;
  onNavigate?: () => void;
}

export function NotificationList({ limit, onNavigate }: NotificationListProps) {
  const navigate = useNavigate();
  const { data: session } = useSession();
  const isAuthenticated = !!session;
  const notifications = useQuery(
    api.notifications.listForUser,
    isAuthenticated ? { limit } : "skip"
  );
  const markAsRead = useMutation(api.notifications.markAsRead);

  const handleClick = async (notification: {
    _id: Id<"notifications">;
    isRead: boolean;
    linkTo?: string;
  }) => {
    if (!notification.isRead) {
      await markAsRead({ notificationId: notification._id });
    }
    if (notification.linkTo) {
      void navigate({ to: notification.linkTo });
    }
    onNavigate?.();
  };

  if (notifications === undefined) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-clevr-blue border-t-transparent" />
      </div>
    );
  }

  if (notifications.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-sm text-muted-foreground">
        <p>No notifications yet</p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-gray-100">
      {notifications.map((notification) => (
        <li
          key={notification._id}
          onClick={() => handleClick(notification)}
          className={`flex items-start gap-3 px-4 py-3 cursor-pointer transition-colors hover:bg-gray-50 ${
            !notification.isRead ? "bg-clevr-light-gray" : ""
          }`}
        >
          <div className="mt-1.5 flex-shrink-0">
            {!notification.isRead ? (
              <span className="block h-2 w-2 rounded-full bg-clevr-blue" />
            ) : (
              <span className="block h-2 w-2" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p
              className={`text-sm leading-snug ${
                !notification.isRead ? "font-semibold text-clevr-dark-navy" : "text-clevr-dark-navy"
              }`}
            >
              {notification.title}
            </p>
            {notification.message && (
              <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">
                {notification.message}
              </p>
            )}
            <p className="mt-1 text-[11px] text-muted-foreground">
              {relativeTime(notification.createdAt)}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
