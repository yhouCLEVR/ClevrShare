"use client";

import { Card, CardContent } from "@/components/ui/card";
import { DeltaIndicator } from "./delta-indicator";
import { CLEVR_COLORS } from "@/lib/constants";
import { TrendingUp, BarChart3, Flame, CheckCircle, Star } from "lucide-react";

interface OverviewCardsProps {
  data: {
    teamOverview: {
      totalEngagements: number;
      avgEngagementLevel: number;
      avgStreak: number;
      prevTotalEngagements: number | null;
      prevAvgEngagementLevel: number | null;
      prevAvgStreak: number | null;
    };
    assignmentStats: {
      completionRate: number;
    };
    members: {
      name?: string;
      articlesEngaged: number;
      prevArticlesEngaged: number;
    }[];
  };
}

export function OverviewCards({ data }: OverviewCardsProps) {
  const { teamOverview, assignmentStats, members } = data;

  // Find most improved member
  const mostImproved = members.reduce<{ name: string; delta: number } | null>(
    (best, m) => {
      const delta = m.articlesEngaged - m.prevArticlesEngaged;
      if (!best || delta > best.delta) {
        return { name: m.name ?? "Unknown", delta };
      }
      return best;
    },
    null,
  );

  const cards = [
    {
      label: "Total Engagements",
      value: teamOverview.totalEngagements,
      prev: teamOverview.prevTotalEngagements,
      color: CLEVR_COLORS.tealBlue,
      icon: TrendingUp,
    },
    {
      label: "Avg Engagement Level",
      value: teamOverview.avgEngagementLevel,
      prev: teamOverview.prevAvgEngagementLevel,
      color: CLEVR_COLORS.warmTan,
      icon: BarChart3,
      formatValue: (v: number) => v.toFixed(1),
    },
    {
      label: "Avg Streak",
      value: teamOverview.avgStreak,
      prev: teamOverview.prevAvgStreak,
      color: CLEVR_COLORS.coralPink,
      icon: Flame,
      formatValue: (v: number) => v.toFixed(1),
    },
    {
      label: "Completion Rate",
      value: assignmentStats.completionRate,
      prev: null,
      color: CLEVR_COLORS.mediumTeal,
      icon: CheckCircle,
      formatValue: (v: number) => `${v}%`,
    },
    {
      label: "Most Improved",
      value: mostImproved?.delta ?? 0,
      prev: null,
      color: CLEVR_COLORS.slateBlue,
      icon: Star,
      customDisplay: mostImproved && mostImproved.delta > 0
        ? mostImproved.name
        : "—",
      subtitle: mostImproved && mostImproved.delta > 0
        ? `+${mostImproved.delta} articles`
        : "No change",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Card key={card.label} className="shadow-card">
            <CardContent className="pt-5 pb-4">
              <div className="flex items-center justify-between mb-3">
                <div
                  className="flex h-8 w-8 items-center justify-center rounded-lg"
                  style={{ backgroundColor: `${card.color}20` }}
                >
                  <Icon className="h-4 w-4" style={{ color: card.color }} />
                </div>
                {card.prev !== undefined && (
                  <DeltaIndicator current={card.value} previous={card.prev} />
                )}
              </div>
              <p className="text-2xl font-bold tracking-tight">
                {card.customDisplay ?? (card.formatValue ? card.formatValue(card.value) : card.value)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {card.subtitle ?? card.label}
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
