"use client";

import { cn } from "@/lib/utils";
import { TEMPLATES } from "@/lib/constants";
import { Doc, Id } from "@/convex/_generated/dataModel";
import { DifficultyBadge } from "./difficulty-badge";
import { TemplateBadge } from "./template-badge";
import { Clock, Heart, AlertTriangle, Play } from "lucide-react";
import { TrafficLightRing } from "@/components/engagement/traffic-light-ring";
import { BookmarkButton } from "@/components/engagement/bookmark-button";
import { AddToCollectionButton } from "@/components/collections/add-to-collection-button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useState } from "react";
import { proxyImageUrl } from "@/lib/image-proxy";
import { getContentTypeLabels } from "@/lib/content-type-labels";

export type ArticleWithDomain = Doc<"articles"> & {
  domain?: { name: string; color?: string } | null;
  tags?: { _id: Id<"tags">; name: string }[];
};

interface ArticleCardProps {
  article: ArticleWithDomain;
  engagementLevel?: "none" | "clicked" | "partial" | "full";
  shared?: boolean;
  isBookmarked?: boolean;
  isNew?: boolean;
  isUnderReview?: boolean;
  /** When true, the card is dimmed to signal the user has already read/opened it. */
  isRead?: boolean;
  onClick?: () => void;
}

function formatRelativeDate(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 30) {
    const d = new Date(timestamp);
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  }
  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (minutes > 0) return `${minutes}m ago`;
  return "Just now";
}

// Map legacy template types to new equivalents
const LEGACY_TYPE_MAP: Record<string, string> = {
  deepDive: "article",
  externalLink: "article",
  blog: "article",
};

// UI-02: Gradient fallback colors based on domain color
function domainGradient(color?: string): string {
  const base = color ?? "#94B8BF";
  return `linear-gradient(135deg, ${base}cc 0%, ${base}66 100%)`;
}

export function ArticleCard({ article, engagementLevel, shared, isBookmarked: bookmarked, isNew, isUnderReview, isRead, onClick }: ArticleCardProps) {
  const resolvedType = (LEGACY_TYPE_MAP[article.templateType] ?? article.templateType) as keyof typeof TEMPLATES;
  const template = TEMPLATES[resolvedType];
  const tags = article.tags ?? [];
  const visibleTags = tags.slice(0, 3);
  const overflowCount = tags.length - 3;
  const [imgError, setImgError] = useState(false);
  const contentLabels = getContentTypeLabels(article.templateType);

  const hasCoverImage = article.coverImage && !imgError;

  return (
    <div
      onClick={onClick}
      className={cn(
        "group relative rounded-xl shadow-card hover:shadow-card-hover hover:-translate-y-1 transition-all duration-200 cursor-pointer animate-fade-in overflow-hidden",
        "border-l-4",
        // Read/opened cards get a lighter, more transparent background
        isRead ? "bg-clevr-light-gray/50 opacity-70 hover:opacity-100" : "bg-white"
      )}
      style={{ borderLeftColor: template.color }}
    >
      {/* NEW badge */}
      {isNew && (
        <span className="absolute top-2 left-2 z-10 inline-flex items-center rounded-full bg-green-500 px-2 py-0.5 text-[10px] font-bold uppercase text-white shadow-sm">
          NEW
        </span>
      )}

      {/* B-07: Under review badge */}
      {isUnderReview && (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <span
                className="absolute left-2 z-10 inline-flex items-center gap-1 rounded-full bg-amber-100 border border-amber-300 px-2 py-0.5 text-[10px] font-semibold text-amber-800 shadow-sm"
                style={{ top: isNew ? "2rem" : "0.5rem" }}
              >
                <AlertTriangle className="h-3 w-3" />
                Under review
              </span>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs max-w-[200px]">
              This article has been flagged for curator review due to a high-priority report.
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}

      {/* Bookmark + Collection buttons */}
      {bookmarked !== undefined && (
        <div className={cn(
          "absolute top-2 right-2 z-10 flex flex-col gap-1 transition-opacity",
          bookmarked ? "opacity-100" : "opacity-0 group-hover:opacity-100"
        )}>
          <BookmarkButton
            articleId={article._id}
            isBookmarked={bookmarked}
            size="sm"
          />
          <AddToCollectionButton articleId={article._id} variant="icon" />
        </div>
      )}

      {/* UI-02: Image header with gradient fallback */}
      {hasCoverImage ? (
        <div className="relative">
          <img
            src={proxyImageUrl(article.coverImage!)}
            alt=""
            className="w-full h-40 object-cover"
            onError={() => setImgError(true)}
          />
          {/* Q-03: Play icon overlay for video content */}
          {contentLabels.showPlayOverlay && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="rounded-full bg-black/60 p-3 shadow-lg">
                <Play className="h-6 w-6 text-white fill-white" />
              </div>
            </div>
          )}
        </div>
      ) : (
        <div
          className="relative w-full h-24 flex items-end px-4 pb-2"
          style={{ background: domainGradient(article.domain?.color) }}
        >
          {article.domain && (
            <span className="text-white/90 text-xs font-medium">
              {article.domain.name}
            </span>
          )}
          {/* Q-03: Play icon overlay for video content on gradient fallback */}
          {contentLabels.showPlayOverlay && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="rounded-full bg-black/40 p-2">
                <Play className="h-5 w-5 text-white fill-white" />
              </div>
            </div>
          )}
        </div>
      )}
      <div className="p-4 space-y-3">
        {/* Tags row: domain + template + difficulty — all grouped left, soft colors */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {article.domain && hasCoverImage && (
            <span
              className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium"
              style={{ backgroundColor: `${article.domain.color ?? "#94B8BF"}18`, color: article.domain.color ?? "#94B8BF" }}
            >
              {article.domain.name}
            </span>
          )}
          <TemplateBadge templateType={article.templateType} />
          <DifficultyBadge difficulty={article.difficulty} />
          {engagementLevel && (
            <TrafficLightRing level={engagementLevel} shared={shared} size="sm" />
          )}
        </div>

        {/* Title — more breathing room via mt in space-y-3 */}
        <h3
          className="text-heading-sm text-clevr-dark-navy line-clamp-2 group-hover:text-clevr-medium-teal transition-colors break-words"
          title={article.title}
        >
          {article.title}
        </h3>

        {/* Description — improved line height */}
        {article.description && (
          <p className="text-body-sm text-gray-600 line-clamp-2 leading-relaxed">
            {article.description}
          </p>
        )}

        {/* Curator note */}
        {article.curatorNote && (
          <div className="border-l-2 border-clevr-warm-tan pl-3 py-1">
            <p className="text-body-sm text-clevr-slate-blue italic line-clamp-1">
              {article.curatorNote}
            </p>
          </div>
        )}

        {/* Tags */}
        {visibleTags.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap">
            {visibleTags.map((tag) => (
              <span
                key={tag._id}
                className="inline-flex items-center rounded-full bg-clevr-light-gray px-2 py-0.5 text-tiny text-clevr-dark-navy"
              >
                {tag.name}
              </span>
            ))}
            {overflowCount > 0 && (
              <span className="text-tiny text-muted-foreground">
                +{overflowCount} more
              </span>
            )}
          </div>
        )}

        {/* Footer: date + read time (left) | likes (right) */}
        <div className="flex items-center justify-between text-tiny text-muted-foreground pt-2 border-t border-clevr-light-gray">
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {formatRelativeDate(article.createdAt)} &middot; {article.estimatedReadTime}m {contentLabels.timeSuffix}
          </span>
          {(article.likeCount ?? 0) > 0 && (
            <span className="flex items-center gap-1">
              <Heart className="h-3 w-3" />
              {article.likeCount}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
