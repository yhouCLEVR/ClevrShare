"use client";

import { Flame } from "lucide-react";
import { cn } from "@/lib/utils";

interface StreakIndicatorProps {
  count: number;
  className?: string;
}

const MILESTONES = [7, 30, 100];

export function StreakIndicator({ count, className }: StreakIndicatorProps) {
  const active = count > 0;

  return (
    <div className={cn("inline-flex items-center gap-1.5", className)}>
      <Flame
        className={cn(
          "h-5 w-5",
          active
            ? "text-orange-500 animate-streak-fire"
            : "text-clevr-cool-gray"
        )}
      />
      <span
        className={cn(
          "font-semibold text-body-sm",
          active ? "text-orange-600" : "text-clevr-cool-gray"
        )}
      >
        {count}
      </span>
      {/* Milestone dots */}
      <div className="flex gap-0.5 ml-1">
        {MILESTONES.map((m) => (
          <div
            key={m}
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              count >= m ? "bg-orange-400" : "bg-gray-200"
            )}
            title={`${m}-day streak`}
          />
        ))}
      </div>
    </div>
  );
}
