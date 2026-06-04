"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import { Bookmark } from "lucide-react";
import { cn } from "@/lib/utils";
import { useRef, useState, useEffect } from "react";

interface BookmarkButtonProps {
  articleId: Id<"articles">;
  /** Hint from the parent — used only until the reactive query loads. */
  isBookmarked?: boolean;
  size?: "sm" | "md";
}

export function BookmarkButton({
  articleId,
  isBookmarked: parentHint,
  size = "sm",
}: BookmarkButtonProps) {
  const toggle = useMutation(api.bookmarks.toggle);

  // B-02/B-03: Subscribe directly to Convex for authoritative bookmark state.
  // This makes the icon reactive regardless of parent re-renders.
  const serverBookmarked = useQuery(api.bookmarks.isBookmarked, { articleId });

  // Optimistic local state: set immediately on click, cleared when server catches up.
  const [optimistic, setOptimistic] = useState<boolean | null>(null);
  const prevServerRef = useRef(serverBookmarked);

  // Clear optimistic override once the server value changes (i.e. catches up).
  useEffect(() => {
    if (
      optimistic !== null &&
      serverBookmarked !== undefined &&
      prevServerRef.current !== serverBookmarked
    ) {
      setOptimistic(null);
    }
    prevServerRef.current = serverBookmarked;
  }, [serverBookmarked, optimistic]);

  // Derive the displayed state: optimistic > server > parent hint > false
  const bookmarked =
    optimistic ?? serverBookmarked ?? parentHint ?? false;

  const handleClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setOptimistic(!bookmarked);
    try {
      await toggle({ articleId });
    } catch {
      // Revert on error
      setOptimistic(null);
    }
  };

  const iconSize = size === "sm" ? "h-4 w-4" : "h-5 w-5";
  const btnSize = size === "sm" ? "h-7 w-7" : "h-8 w-8";

  return (
    <button
      onClick={handleClick}
      className={cn(
        "inline-flex items-center justify-center rounded-full transition-all",
        btnSize,
        bookmarked
          ? "bg-clevr-medium-teal/10 text-clevr-medium-teal hover:bg-clevr-medium-teal/20"
          : "bg-white/80 text-clevr-cool-gray hover:text-clevr-medium-teal hover:bg-white"
      )}
      title={bookmarked ? "Remove bookmark" : "Bookmark"}
    >
      <Bookmark
        className={cn(iconSize, bookmarked && "fill-current")}
      />
    </button>
  );
}
