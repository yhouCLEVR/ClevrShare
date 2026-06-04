"use client";

import { ArticleWithDomain } from "@/components/articles/article-card";
import { DifficultyBadge } from "@/components/articles/difficulty-badge";
import { BookmarkButton } from "@/components/engagement/bookmark-button";
import { Zap } from "lucide-react";
import { Id } from "../../../convex/_generated/dataModel";
import { proxyImageUrl } from "@/lib/image-proxy";

interface PushedBannerProps {
  articles: ArticleWithDomain[];
  bookmarkedSet?: Set<string>;
  onArticleClick: (articleId: string) => void;
}

export function PushedBanner({ articles, bookmarkedSet, onArticleClick }: PushedBannerProps) {
  if (articles.length === 0) return null;

  return (
    <div className="flex gap-4 overflow-x-auto pb-2 -mx-1 px-1 scrollbar-thin">
      {articles.map((article) => (
        <div
          key={article._id}
          onClick={() => onArticleClick(article._id)}
          className="group relative flex-shrink-0 w-[340px] bg-white rounded-lg shadow-card hover:shadow-card-hover transition-shadow cursor-pointer border-l-4 border-clevr-coral-pink overflow-hidden animate-fade-in"
        >
          {bookmarkedSet && (
            <div className={`absolute top-2 right-2 z-10 transition-opacity ${bookmarkedSet.has(article._id.toString()) ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}>
              <BookmarkButton
                articleId={article._id as Id<"articles">}
                isBookmarked={bookmarkedSet.has(article._id.toString())}
                size="sm"
              />
            </div>
          )}
          {article.coverImage && (
            <img
              src={proxyImageUrl(article.coverImage)}
              alt=""
              className="w-full h-36 object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
          )}
          <div className="p-5 space-y-3">
            {/* Must Read badge */}
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 rounded-full bg-clevr-coral-pink/10 px-2.5 py-0.5 text-xs font-semibold text-clevr-coral-pink">
                <Zap className="h-3 w-3" />
                Must Read
              </span>
              <DifficultyBadge difficulty={article.difficulty} />
            </div>

            {/* Domain */}
            {article.domain && (
              <span
                className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium text-white"
                style={{ backgroundColor: article.domain.color ?? "#94B8BF" }}
              >
                {article.domain.name}
              </span>
            )}

            {/* UI-01: Title with truncation and tooltip */}
            <h3
              className="text-heading-sm text-clevr-dark-navy line-clamp-2 group-hover:text-clevr-medium-teal transition-colors break-words"
              title={article.title}
            >
              {article.title}
            </h3>

            {/* Curator note preview */}
            {article.curatorNote && (
              <div className="border-l-2 border-clevr-warm-tan pl-3 py-1">
                <p className="text-body-sm text-clevr-slate-blue italic line-clamp-2">
                  {article.curatorNote}
                </p>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
