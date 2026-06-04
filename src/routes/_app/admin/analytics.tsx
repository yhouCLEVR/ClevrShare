import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { CLEVR_COLORS } from "@/lib/constants";

type Period = "week" | "month" | "allTime";

export const Route = createFileRoute("/_app/admin/analytics")({ component: AdminAnalyticsPage });

function AdminAnalyticsPage() {
  const user = useQuery(api.users.getCurrentUser);
  const [period, setPeriod] = useState<Period>("allTime");

  const data = useQuery(api.analytics.getAdminAnalytics, { period });

  if (user === undefined) {
    return <div className="p-8 text-center text-muted-foreground">Loading...</div>;
  }
  if (!user || !(user.roles ?? []).includes("admin")) {
    return (
      <div className="p-8 text-center">
        <h1 className="text-2xl font-bold text-destructive">Access Denied</h1>
        <p className="text-muted-foreground mt-2">Admin access required.</p>
      </div>
    );
  }

  const overviewCards = data
    ? [
        { label: "Active Users", value: data.overview.activeUsers, color: CLEVR_COLORS.tealBlue },
        { label: "Articles Published", value: data.overview.totalArticles, color: CLEVR_COLORS.coralPink },
        { label: "Total Engagements", value: data.overview.totalEngagements, color: CLEVR_COLORS.warmTan },
        { label: "Avg Streak", value: data.overview.avgStreak, color: CLEVR_COLORS.mediumTeal },
      ]
    : [];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-heading-xl text-clevr-dark-navy">Platform Analytics</h1>
          <p className="text-body text-muted-foreground mt-1">
            Company-wide engagement and content health overview.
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

      {/* Overview Cards */}
      {data ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {overviewCards.map((card) => (
            <Card key={card.label} className="shadow-card">
              <CardContent className="pt-6">
                <div
                  className="w-2 h-2 rounded-full mb-2"
                  style={{ backgroundColor: card.color }}
                />
                <p className="text-3xl font-bold">{card.value}</p>
                <p className="text-sm text-muted-foreground mt-1">{card.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center text-muted-foreground py-8">Loading analytics...</div>
      )}

      {/* Content Health Alerts */}
      {data && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Content Health</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold"
                  style={{ backgroundColor: CLEVR_COLORS.warmTan }}
                >
                  {data.contentHealth.expiringSoon}
                </div>
                <div>
                  <p className="text-sm font-medium">Expiring Soon</p>
                  <p className="text-xs text-muted-foreground">Within 30 days</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold"
                  style={{ backgroundColor: CLEVR_COLORS.coralPink }}
                >
                  {data.contentHealth.deprecated}
                </div>
                <div>
                  <p className="text-sm font-medium">Deprecated</p>
                  <p className="text-xs text-muted-foreground">Needs review</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold"
                  style={{ backgroundColor: CLEVR_COLORS.slateBlue }}
                >
                  {data.contentHealth.lowEngagement}
                </div>
                <div>
                  <p className="text-sm font-medium">Low Engagement</p>
                  <p className="text-xs text-muted-foreground">Under 5 views</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Team Comparison */}
      {data && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Team Comparison</CardTitle>
          </CardHeader>
          <CardContent>
            {data.teamComparison.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No teams found.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Team</TableHead>
                    <TableHead className="text-right">Total Engagements</TableHead>
                    <TableHead className="text-right">Avg Engagement</TableHead>
                    <TableHead className="text-right">Active Members</TableHead>
                    <TableHead className="text-right">Total Members</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.teamComparison.map((team) => (
                    <TableRow key={team._id}>
                      <TableCell className="font-medium">{team.name}</TableCell>
                      <TableCell className="text-right">{team.totalEngagements}</TableCell>
                      <TableCell className="text-right">{team.avgEngagement}</TableCell>
                      <TableCell className="text-right">{team.activeMembers}</TableCell>
                      <TableCell className="text-right">{team.totalMembers}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {/* Domain Stats */}
      {data && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Domain Statistics</CardTitle>
          </CardHeader>
          <CardContent>
            {data.domainStats.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No domains found.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Domain</TableHead>
                    <TableHead className="text-right">Articles</TableHead>
                    <TableHead className="text-right">Engagements</TableHead>
                    <TableHead className="text-right">Engagement Rate</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.domainStats.map((domain) => (
                    <TableRow key={domain._id}>
                      <TableCell className="font-medium">{domain.name}</TableCell>
                      <TableCell className="text-right">{domain.articleCount}</TableCell>
                      <TableCell className="text-right">{domain.engagementCount}</TableCell>
                      <TableCell className="text-right">
                        <Badge
                          variant="outline"
                          style={{
                            borderColor:
                              domain.engagementRate > 2
                                ? CLEVR_COLORS.mediumTeal
                                : domain.engagementRate > 0.5
                                  ? CLEVR_COLORS.warmTan
                                  : CLEVR_COLORS.coolGray,
                          }}
                        >
                          {domain.engagementRate}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
