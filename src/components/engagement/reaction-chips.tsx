"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { cn } from "@/lib/utils";
import { REACTION_CHIPS } from "@/lib/constants";
import {
  ThumbsUp,
  Star,
  Wrench,
  Lightbulb,
  ArrowDown,
  ArrowUp,
} from "lucide-react";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  ThumbsUp,
  Star,
  Wrench,
  Lightbulb,
  ArrowDown,
  ArrowUp,
};

interface ReactionChipsProps {
  articleId: Id<"articles">;
  userReactions?: string[];
  reactionCounts?: Record<string, number>;
}

export function ReactionChips({
  articleId,
  userReactions = [],
  reactionCounts = {},
}: ReactionChipsProps) {
  const toggleReaction = useMutation((api as any).interactions.toggleReaction);
  const [animatingChip, setAnimatingChip] = useState<string | null>(null);

  const handleToggle = async (reaction: string) => {
    setAnimatingChip(reaction);
    try {
      await toggleReaction({ articleId, reaction });
    } catch (e) {
      console.error("Failed to toggle reaction:", e);
    }
    setTimeout(() => setAnimatingChip(null), 300);
  };

  return (
    <div className="flex flex-wrap gap-2">
      {Object.entries(REACTION_CHIPS).map(([key, chip]) => {
        const Icon = ICON_MAP[chip.icon];
        const isSelected = userReactions.includes(key);
        const count = reactionCounts[key] ?? 0;

        return (
          <button
            key={key}
            onClick={() => handleToggle(key)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-body-sm font-medium transition-all",
              "border shadow-chip hover:scale-105 active:scale-95",
              animatingChip === key && "animate-chip-pop",
              isSelected
                ? "text-white border-transparent"
                : "bg-white text-clevr-dark-navy border-clevr-cool-gray/40 hover:border-clevr-cool-gray",
            )}
            style={
              isSelected
                ? { backgroundColor: chip.color, borderColor: chip.color }
                : undefined
            }
          >
            {Icon && <Icon className="h-3.5 w-3.5" />}
            <span>{chip.label}</span>
            {count > 0 && (
              <span
                className={cn(
                  "ml-0.5 rounded-full px-1.5 text-tiny font-semibold",
                  isSelected
                    ? "bg-white/25"
                    : "bg-clevr-light-gray",
                )}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
