"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { AlertTriangle, PartyPopper, TrendingDown, TrendingUp, ClipboardCheck } from "lucide-react";
import { CLEVR_COLORS } from "@/lib/constants";

interface InsightsPanelProps {
  data: {
    teamOverview: {
      totalEngagements: number;
      prevTotalEngagements: number | null;
    };
    members: {
      name?: string;
      articlesEngaged: number;
      streak: number;
    }[];
    domainBreakdown: { domainName: string; count: number }[];
    allDomains: { name: string }[];
    assignmentStats: { completionRate: number; total: number };
  };
  period: string;
}

interface Insight {
  type: "warning" | "celebration" | "alert" | "trend" | "assignment";
  message: string;
}

const insightStyles = {
  warning: {
    icon: AlertTriangle,
    borderColor: CLEVR_COLORS.coralPink,
    bgColor: `${CLEVR_COLORS.coralPink}10`,
    iconColor: CLEVR_COLORS.coralPink,
  },
  celebration: {
    icon: PartyPopper,
    borderColor: CLEVR_COLORS.warmTan,
    bgColor: `${CLEVR_COLORS.warmTan}10`,
    iconColor: CLEVR_COLORS.warmTan,
  },
  alert: {
    icon: TrendingDown,
    borderColor: CLEVR_COLORS.slateBlue,
    bgColor: `${CLEVR_COLORS.slateBlue}10`,
    iconColor: CLEVR_COLORS.slateBlue,
  },
  trend: {
    icon: TrendingUp,
    borderColor: CLEVR_COLORS.tealBlue,
    bgColor: `${CLEVR_COLORS.tealBlue}10`,
    iconColor: CLEVR_COLORS.tealBlue,
  },
  assignment: {
    icon: ClipboardCheck,
    borderColor: CLEVR_COLORS.mediumTeal,
    bgColor: `${CLEVR_COLORS.mediumTeal}10`,
    iconColor: CLEVR_COLORS.mediumTeal,
  },
};

const periodLabel: Record<string, string> = {
  week: "week",
  month: "month",
  allTime: "period",
};

function generateInsights(data: InsightsPanelProps["data"], period: string): Insight[] {
  const insights: Insight[] = [];
  const pLabel = periodLabel[period] ?? "period";

  // Warning: inactive members
  const inactive = data.members.filter((m) => m.articlesEngaged === 0);
  if (inactive.length > 0) {
    insights.push({
      type: "warning",
      message: `${inactive.length} member${inactive.length > 1 ? "s haven't" : " hasn't"} engaged this ${pLabel}.`,
    });
  }

  // Celebration: longest streak
  const longestStreak = data.members.reduce<{ name?: string; streak: number }>(
    (best, m) => (m.streak > best.streak ? { name: m.name, streak: m.streak } : best),
    { name: "", streak: 0 },
  );
  if (longestStreak.streak >= 3) {
    insights.push({
      type: "celebration",
      message: `${longestStreak.name ?? "A team member"} is on a ${longestStreak.streak}-day streak — longest on the team!`,
    });
  }

  // Alert: underrepresented domains
  const totalEngagements = data.domainBreakdown.reduce((s, d) => s + d.count, 0);
  if (totalEngagements > 0) {
    for (const domain of data.domainBreakdown) {
      const pct = Math.round((domain.count / totalEngagements) * 100);
      if (pct <= 5 && data.domainBreakdown.length > 3) {
        insights.push({
          type: "alert",
          message: `${domain.domainName} underrepresented — only ${pct}% of engagement.`,
        });
        break; // Only show one domain alert
      }
    }
  }

  // Trend: engagement change vs previous period
  if (data.teamOverview.prevTotalEngagements !== null && data.teamOverview.prevTotalEngagements > 0) {
    const change = Math.round(
      ((data.teamOverview.totalEngagements - data.teamOverview.prevTotalEngagements) /
        data.teamOverview.prevTotalEngagements) *
        100,
    );
    if (change !== 0) {
      insights.push({
        type: "trend",
        message: `Team engagement ${change > 0 ? "up" : "down"} ${Math.abs(change)}% vs last ${pLabel}.`,
      });
    }
  }

  // Assignment: completion rate
  if (data.assignmentStats.total > 0 && data.assignmentStats.completionRate < 70) {
    insights.push({
      type: "assignment",
      message: `Only ${data.assignmentStats.completionRate}% of assignments completed.`,
    });
  }

  // Knowledge gap
  const engagedDomains = new Set(data.domainBreakdown.map((d) => d.domainName));
  const missingDomains = data.allDomains.filter((d) => !engagedDomains.has(d.name));
  if (missingDomains.length > 0 && data.allDomains.length > 0) {
    insights.push({
      type: "alert",
      message: `Your team has engaged with ${engagedDomains.size} of ${data.allDomains.length} domains.`,
    });
  }

  return insights;
}

export function InsightsPanel({ data, period }: InsightsPanelProps) {
  const insights = generateInsights(data, period);

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-lg">Insights & Alerts</CardTitle>
      </CardHeader>
      <CardContent>
        {insights.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4">
            No notable insights for this period. Your team is on track!
          </p>
        ) : (
          <div className="space-y-3">
            {insights.map((insight, i) => {
              const style = insightStyles[insight.type];
              const Icon = style.icon;
              return (
                <div
                  key={i}
                  className="flex items-start gap-3 rounded-lg px-3 py-2.5 text-sm"
                  style={{
                    borderLeft: `3px solid ${style.borderColor}`,
                    backgroundColor: style.bgColor,
                  }}
                >
                  <Icon
                    className="h-4 w-4 mt-0.5 flex-shrink-0"
                    style={{ color: style.iconColor }}
                  />
                  <span className="text-foreground leading-snug">{insight.message}</span>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
