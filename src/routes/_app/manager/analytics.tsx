import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { OverviewCards } from "@/components/analytics/overview-cards";
import { EngagementTimelineChart } from "@/components/analytics/engagement-timeline-chart";
import { InsightsPanel } from "@/components/analytics/insights-panel";
import { TeamMemberChart } from "@/components/analytics/team-member-chart";
import { DomainBarChart } from "@/components/analytics/domain-bar-chart";
import { EngagementFunnel } from "@/components/analytics/engagement-funnel";
import { TeamMemberTable } from "@/components/analytics/team-member-table";
import { MemberSpotlightDialog } from "@/components/analytics/member-spotlight-dialog";

type Period = "week" | "month" | "allTime";

export const Route = createFileRoute("/_app/manager/analytics")({ component: ManagerAnalyticsPage });

function ManagerAnalyticsPage() {
  const user = useQuery(api.users.getCurrentUser);
  const [period, setPeriod] = useState<Period>("month");
  const [spotlightMemberId, setSpotlightMemberId] = useState<string | null>(null);

  const data = useQuery(api.analytics.getManagerAnalytics, { period });

  if (user === undefined) {
    return <div className="p-8 text-center text-muted-foreground">Loading...</div>;
  }
  if (!user || (!(user.roles ?? []).includes("manager") && !(user.roles ?? []).includes("admin"))) {
    return (
      <div className="p-8 text-center">
        <h1 className="text-2xl font-bold text-destructive">Access Denied</h1>
        <p className="text-muted-foreground mt-2">Manager access required.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-heading-xl text-clevr-dark-navy">Team Analytics</h1>
          <p className="text-body text-muted-foreground mt-1">
            Monitor your team&apos;s learning engagement and identify growth opportunities.
          </p>
        </div>
        <Select value={period} onValueChange={(v) => setPeriod(v as Period)}>
          <SelectTrigger className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="week">This Week</SelectItem>
            <SelectItem value="month">This Month</SelectItem>
            <SelectItem value="allTime">All Time</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {!data ? (
        <div className="text-center text-muted-foreground py-12">Loading analytics...</div>
      ) : (
        <>
          {/* Row 1: Overview Cards */}
          <OverviewCards data={data} />

          {/* Row 2: Timeline + Insights */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
            <div className="lg:col-span-3">
              <EngagementTimelineChart data={data.engagementTimeSeries} period={period} />
            </div>
            <div className="lg:col-span-2">
              <InsightsPanel data={data} period={period} />
            </div>
          </div>

          {/* Row 3: Member Ranking + Domain Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <TeamMemberChart members={data.members} />
            <DomainBarChart
              domainBreakdown={data.domainBreakdown}
              allDomains={data.allDomains}
            />
          </div>

          {/* Row 4: Engagement Funnel */}
          <EngagementFunnel funnel={data.engagementFunnel} />

          {/* Row 5: Enhanced Member Table */}
          <TeamMemberTable
            members={data.members}
            onMemberClick={(id) => setSpotlightMemberId(id)}
          />

          {/* Member Spotlight Dialog */}
          <MemberSpotlightDialog
            memberId={spotlightMemberId}
            period={period}
            onClose={() => setSpotlightMemberId(null)}
          />
        </>
      )}
    </div>
  );
}
