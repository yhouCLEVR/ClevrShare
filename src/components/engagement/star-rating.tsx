"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { cn } from "@/lib/utils";
import { Star } from "lucide-react";

interface StarRatingProps {
  articleId: Id<"articles">;
  currentRating?: number;
  averageRating?: number;
  ratingCount?: number;
  readonly?: boolean;
}

export function StarRating({
  articleId,
  currentRating = 0,
  averageRating = 0,
  ratingCount = 0,
  readonly = false,
}: StarRatingProps) {
  const setRating = useMutation((api as any).interactions.setRating);
  const [hoverRating, setHoverRating] = useState(0);

  const displayRating = readonly ? averageRating : (hoverRating || currentRating);

  const handleClick = async (rating: number) => {
    if (readonly) return;
    try {
      await setRating({ articleId, rating });
    } catch (e) {
      console.error("Failed to set rating:", e);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= Math.round(displayRating);
          return (
            <button
              key={star}
              type="button"
              disabled={readonly}
              onClick={() => handleClick(star)}
              onMouseEnter={() => !readonly && setHoverRating(star)}
              onMouseLeave={() => !readonly && setHoverRating(0)}
              className={cn(
                "transition-transform",
                !readonly && "hover:scale-110 cursor-pointer",
                readonly && "cursor-default",
              )}
            >
              <Star
                className={cn(
                  "h-5 w-5 transition-colors",
                  filled
                    ? "fill-engagement-champion text-engagement-champion"
                    : "fill-none text-clevr-cool-gray",
                )}
              />
            </button>
          );
        })}
      </div>
      {(averageRating > 0 || ratingCount > 0) && (
        <span className="text-body-sm text-muted-foreground">
          {averageRating > 0 && averageRating.toFixed(1)}
          {ratingCount > 0 && ` (${ratingCount} rating${ratingCount !== 1 ? "s" : ""})`}
        </span>
      )}
    </div>
  );
}
