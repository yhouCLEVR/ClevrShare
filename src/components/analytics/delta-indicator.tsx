"use client";

import { ArrowUp, ArrowDown, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

interface DeltaIndicatorProps {
  current: number;
  previous: number | null;
  format?: "percent" | "number";
  className?: string;
}

export function DeltaIndicator({
  current,
  previous,
  format = "percent",
  className,
}: DeltaIndicatorProps) {
  if (previous === null || previous === undefined) {
    return (
      <span className={cn("inline-flex items-center gap-0.5 text-xs text-muted-foreground", className)}>
        <Minus className="h-3 w-3" />
        <span>—</span>
      </span>
    );
  }

  if (previous === 0 && current === 0) {
    return (
      <span className={cn("inline-flex items-center gap-0.5 text-xs text-muted-foreground", className)}>
        <Minus className="h-3 w-3" />
        <span>0%</span>
      </span>
    );
  }

  const delta = previous === 0
    ? (current > 0 ? 100 : 0)
    : Math.round(((current - previous) / previous) * 100);

  const isPositive = delta > 0;
  const isNeutral = delta === 0;

  const displayValue = format === "percent"
    ? `${Math.abs(delta)}%`
    : `${Math.abs(Math.round(current - previous))}`;

  if (isNeutral) {
    return (
      <span className={cn("inline-flex items-center gap-0.5 text-xs text-muted-foreground", className)}>
        <Minus className="h-3 w-3" />
        <span>0%</span>
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-xs font-medium",
        isPositive ? "text-emerald-600" : "text-rose-500",
        className,
      )}
    >
      {isPositive ? (
        <ArrowUp className="h-3 w-3" />
      ) : (
        <ArrowDown className="h-3 w-3" />
      )}
      <span>{displayValue}</span>
    </span>
  );
}
