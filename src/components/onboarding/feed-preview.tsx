"use client";

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import { DifficultyBadge } from "@/components/articles/difficulty-badge";
import { Clock } from "lucide-react";

interface FeedPreviewProps {
  domainIds: Id<"domains">[];
  selectedDifficulty?: "beginner" | "intermediate" | "expert" | null;
}

export function FeedPreview({ domainIds, selectedDifficulty }: FeedPreviewProps) {
  const articles = useQuery(
    api.feed.getPreviewArticles,
    domainIds.length > 0 ? { domainIds } : "skip"
  );

  // Empty state — ghost cards
  if (domainIds.length === 0) {
    return (
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-clevr-medium-teal tracking-wide">
          Your feed preview
        </h3>
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-20 rounded-xl bg-clevr-light-gray/60 border-2 border-dashed border-clevr-cool-gray/30 flex items-center justify-center"
            >
              <span className="text-xs text-clevr-cool-gray">
                {i === 1 ? "Select a topic to see your feed" : ""}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Loading state
  if (articles === undefined) {
    return (
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-clevr-medium-teal tracking-wide">
          Your feed preview
        </h3>
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 rounded-xl bg-clevr-light-gray" />
          ))}
        </div>
      </div>
    );
  }

  // No articles found for selected domains
  if (articles.length === 0) {
    return (
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-clevr-medium-teal tracking-wide">
          Your feed preview
        </h3>
        <div className="flex items-center justify-center h-40 rounded-xl bg-clevr-light-gray/40 border border-dashed border-clevr-cool-gray/30">
          <p className="text-sm text-clevr-cool-gray text-center px-4">
            No articles available yet for these topics. Content will appear as it&apos;s published.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-clevr-medium-teal tracking-wide">
        Your feed preview
      </h3>
      <div className="space-y-3">
        {articles.map((article) => {
          const isDifficultyMatch =
            selectedDifficulty && article.difficulty === selectedDifficulty;
          const isDimmed =
            selectedDifficulty && !isDifficultyMatch;

          return (
            <div
              key={article._id}
              className={`rounded-xl bg-white border p-3 transition-all duration-300 ${
                isDifficultyMatch
                  ? "border-clevr-medium-teal shadow-md ring-1 ring-clevr-medium-teal/30"
                  : isDimmed
                    ? "border-clevr-light-gray opacity-50"
                    : "border-clevr-light-gray shadow-card"
              }`}
            >
              <div className="flex items-start gap-3">
                {/* Domain color bar */}
                <div
                  className="w-1 h-12 rounded-full flex-shrink-0 mt-0.5"
                  style={{ backgroundColor: article.domain?.color ?? "#94B8BF" }}
                />
                <div className="flex-1 min-w-0 space-y-1">
                  <h4 className="text-sm font-semibold text-clevr-dark-navy line-clamp-2 leading-snug">
                    {article.title}
                  </h4>
                  <div className="flex items-center gap-2">
                    {article.domain && (
                      <span
                        className="inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium text-white"
                        style={{ backgroundColor: article.domain.color ?? "#94B8BF" }}
                      >
                        {article.domain.name}
                      </span>
                    )}
                    <DifficultyBadge difficulty={article.difficulty} />
                    <span className="flex items-center gap-0.5 text-[10px] text-muted-foreground">
                      <Clock className="h-2.5 w-2.5" />
                      {article.estimatedReadTime}m
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
