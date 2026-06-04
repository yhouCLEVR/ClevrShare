"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { TrafficLightRing } from "./traffic-light-ring";
import { Eye, Heart, Star } from "lucide-react";

interface EngagementActivityProps {
  articleId: Id<"articles">;
}

export function EngagementActivity({ articleId }: EngagementActivityProps) {
  const engagement = useQuery(
    (api as any).interactions.getArticleEngagement,
    { articleId },
  );

  if (!engagement) {
    return (
      <div className="text-body-sm text-muted-foreground">
        Loading engagement...
      </div>
    );
  }

  const {
    totalViews: viewCount,
    totalLikes: likeCount,
    averageRating: avgRating,
    engagedUsers,
  } = engagement as {
    totalViews: number;
    totalLikes: number;
    averageRating: number;
    engagedUsers: Array<{
      userId: string;
      name: string;
      engagementLevel: "none" | "clicked" | "partial" | "full";
      shared: boolean;
      reactions: string[];
    }>;
  };

  const displayUsers = engagedUsers?.slice(0, 10) ?? [];
  const remaining = (engagedUsers?.length ?? 0) - 10;

  return (
    <div className="space-y-3">
      {/* Summary stats */}
      <div className="flex items-center gap-4 text-body-sm text-muted-foreground">
        <span className="flex items-center gap-1">
          <Eye className="h-3.5 w-3.5" />
          {viewCount} view{viewCount !== 1 ? "s" : ""}
        </span>
        <span className="flex items-center gap-1">
          <Heart className="h-3.5 w-3.5" />
          {likeCount} like{likeCount !== 1 ? "s" : ""}
        </span>
        {avgRating > 0 && (
          <span className="flex items-center gap-1">
            <Star className="h-3.5 w-3.5" />
            {avgRating.toFixed(1)} avg
          </span>
        )}
      </div>

      {/* User list */}
      {displayUsers.length > 0 && (
        <div className="space-y-1.5">
          {displayUsers.map((eu, i) => (
            <div key={i} className="flex items-center gap-2 text-body-sm">
              <TrafficLightRing
                level={eu.engagementLevel}
                shared={eu.shared}
                size="sm"
              />
              <span className="text-clevr-dark-navy font-medium">
                {eu.name}
              </span>
              {eu.reactions?.length > 0 && (
                <span className="text-muted-foreground text-tiny">
                  {eu.reactions.join(", ")}
                </span>
              )}
            </div>
          ))}
          {remaining > 0 && (
            <p className="text-tiny text-muted-foreground pl-5">
              and {remaining} more
            </p>
          )}
        </div>
      )}
    </div>
  );
}
