"use client";

import { cn } from "@/lib/utils";
import { COMPLEXITY_LEVELS } from "@/lib/constants";

interface DifficultyBadgeProps {
  difficulty: "beginner" | "intermediate" | "expert";
  className?: string;
}

export function DifficultyBadge({ difficulty, className }: DifficultyBadgeProps) {
  const level = COMPLEXITY_LEVELS[difficulty];

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        className
      )}
      style={{ backgroundColor: `${level.color}18`, color: level.color }}
    >
      {level.label}
    </span>
  );
}
