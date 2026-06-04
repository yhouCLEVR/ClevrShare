"use client";

import { cn } from "@/lib/utils";
import { ENGAGEMENT_LEVELS } from "@/lib/constants";

type EngagementLevel = "none" | "clicked" | "partial" | "full";

interface TrafficLightRingProps {
  level: EngagementLevel;
  shared?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
  children?: React.ReactNode;
}

const sizeClasses = {
  sm: "w-3 h-3",
  md: "w-4 h-4",
  lg: "w-6 h-6",
} as const;

export function TrafficLightRing({
  level,
  shared = false,
  size = "md",
  className,
  children,
}: TrafficLightRingProps) {
  const isChampion = level === "full" && shared;
  const effectiveKey = isChampion ? "champion" : level;
  const config = ENGAGEMENT_LEVELS[effectiveKey];

  // If there are children, render as a wrapper ring around them
  if (children) {
    return (
      <div
        className={cn(
          "rounded-full",
          config.ringClass,
          isChampion && "animate-ring-pulse",
          className,
        )}
        style={{ color: config.color }}
      >
        {children}
      </div>
    );
  }

  // Standalone dot indicator
  return (
    <span
      className={cn(
        "inline-block rounded-full",
        sizeClasses[size],
        isChampion && "animate-ring-pulse",
        className,
      )}
      style={{ backgroundColor: config.color }}
      title={config.label}
    />
  );
}
