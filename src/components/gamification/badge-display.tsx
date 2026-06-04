"use client";

import {
  BookOpen,
  CheckCircle,
  Share2,
  Flame,
  Trophy,
  Compass,
  Star,
  Award,
  Library,
  Share,
  GraduationCap,
  Rocket,
  Target,
  Lock,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ICON_MAP: Record<string, LucideIcon> = {
  BookOpen,
  CheckCircle,
  Share2,
  Flame,
  Trophy,
  Compass,
  Star,
  Award,
  Library,
  Share,
  GraduationCap,
  Rocket,
  Target,
};

interface BadgeItem {
  badgeId: string;
  label: string;
  description: string;
  icon: string;
  earnedAt?: number;
}

interface BadgeDisplayProps {
  badges: BadgeItem[];
  size?: "sm" | "md" | "lg";
}

const sizeClasses = {
  sm: { card: "p-3", icon: "h-6 w-6", title: "text-xs", grid: "gap-2" },
  md: { card: "p-4", icon: "h-8 w-8", title: "text-body-sm", grid: "gap-3" },
  lg: { card: "p-5", icon: "h-10 w-10", title: "text-body", grid: "gap-4" },
};

export function BadgeDisplay({ badges, size = "md" }: BadgeDisplayProps) {
  const s = sizeClasses[size];

  if (badges.length === 0) {
    return (
      <p className="text-body-sm text-muted-foreground py-4">
        No badges available yet.
      </p>
    );
  }

  return (
    <div
      className={cn(
        "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5",
        s.grid
      )}
    >
      {badges.map((badge) => {
        const IconComponent = ICON_MAP[badge.icon] ?? Star;
        const earned = badge.earnedAt !== undefined;
        const isRecent =
          earned && Date.now() - badge.earnedAt! < 24 * 60 * 60 * 1000;

        return (
          <div key={badge.badgeId} className="group relative">
            <div
              className={cn(
                "relative flex flex-col items-center rounded-lg border bg-white shadow-card transition-all cursor-default",
                s.card,
                earned
                  ? "border-clevr-teal-blue/30 hover:shadow-card-hover"
                  : "border-gray-200 opacity-50 grayscale",
                isRecent && "animate-badge-earn"
              )}
            >
              <div
                className={cn(
                  "rounded-full p-2 mb-2",
                  earned ? "bg-clevr-teal-blue/10" : "bg-gray-100"
                )}
              >
                <IconComponent
                  className={cn(
                    s.icon,
                    earned ? "text-clevr-deep-teal" : "text-clevr-cool-gray"
                  )}
                />
              </div>
              <span
                className={cn(
                  "font-semibold text-center leading-tight",
                  s.title,
                  earned ? "text-clevr-dark-navy" : "text-clevr-cool-gray"
                )}
              >
                {badge.label}
              </span>
              {earned && (
                <span className="text-tiny text-muted-foreground mt-1">
                  {new Date(badge.earnedAt!).toLocaleDateString()}
                </span>
              )}
              {!earned && (
                <div className="absolute top-2 right-2">
                  <Lock className="h-3.5 w-3.5 text-clevr-cool-gray" />
                </div>
              )}
            </div>
            {/* Hover tooltip */}
            <div className="absolute left-1/2 -translate-x-1/2 top-full mt-1 z-10 hidden group-hover:block w-48 rounded-md border bg-white p-2 shadow-md">
              <p className="text-body-sm font-medium text-clevr-dark-navy">
                {badge.label}
              </p>
              <p className="text-tiny text-muted-foreground">
                {badge.description}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
