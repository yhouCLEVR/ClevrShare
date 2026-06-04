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
import { REACTION_CHIPS, CLEVR_COLORS } from "@/lib/constants";

type Period = "week" | "month" | "allTime";
type SortField = "title" | "viewCount" | "likeCount" | "avgRating" | "shareCount";
type SortDir = "asc" | "desc";

export const Route = createFileRoute("/_app/creator/analytics")({ component: CreatorAnalyticsPage });

function CreatorAnalyticsPage() {
  const user = useQuery(api.users.getCurrentUser);
  const [period, setPeriod] = useState<Period>("allTime");
  const [sortField, setSortField] = useState<SortField>("viewCount");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const data = useQuery(api.analytics.getCreatorAnalytics, { period });

  if (user === undefined) {
    return <div className="p-8 text-center text-muted-foreground">Loading...</div>;
  }
  if (!user || (!(user.roles ?? []).includes("contentCreator") && !(user.roles ?? []).includes("admin"))) {
    return (
      <div className="p-8 text-center">
        <h1 className="text-2xl font-bold text-destructive">Access Denied</h1>
        <p className="text-muted-foreground mt-2">Content Creator access required.</p>
      </div>
    );
  }

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDir("desc");
    }
  };

  const sortIndicator = (field: SortField) =>
    sortField === field ? (sortDir === "asc" ? " ↑" : " ↓") : "";

  const sortedArticles = data
    ? [...data.articles].sort((a, b) => {
        const aVal = a[sortField] ?? "";
        const bVal = b[sortField] ?? "";
        if (typeof aVal === "string") {
          return sortDir === "asc"
            ? aVal.localeCompare(bVal as string)
            : (bVal as string).localeCompare(aVal);
        }
        return sortDir === "asc"
          ? (aVal as number) - (bVal as number)
          : (bVal as number) - (aVal as number);
      })
    : [];

  const overviewCards = data
    ? [
        { label: "Total Views", value: data.totals.totalViews, color: CLEVR_COLORS.tealBlue },
        { label: "Total Likes", value: data.totals.totalLikes, color: CLEVR_COLORS.coralPink },
        { label: "Avg Rating", value: data.totals.avgRating.toFixed(1), color: CLEVR_COLORS.warmTan },
        { label: "Total Shares", value: data.totals.totalShares, color: CLEVR_COLORS.mediumTeal },
      ]
    : [];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-heading-xl text-clevr-dark-navy">Creator Analytics</h1>
          <p className="text-body text-muted-foreground mt-1">
            Track how your articles are performing.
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

      {/* Articles Table */}
      {data && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Article Performance</CardTitle>
          </CardHeader>
          <CardContent>
            {sortedArticles.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                No articles found for this period.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead
                      className="cursor-pointer select-none"
                      onClick={() => toggleSort("title")}
                    >
                      Title{sortIndicator("title")}
                    </TableHead>
                    <TableHead>Domain</TableHead>
                    <TableHead
                      className="cursor-pointer select-none text-right"
                      onClick={() => toggleSort("viewCount")}
                    >
                      Views{sortIndicator("viewCount")}
                    </TableHead>
                    <TableHead
                      className="cursor-pointer select-none text-right"
                      onClick={() => toggleSort("likeCount")}
                    >
                      Likes{sortIndicator("likeCount")}
                    </TableHead>
                    <TableHead
                      className="cursor-pointer select-none text-right"
                      onClick={() => toggleSort("avgRating")}
                    >
                      Avg Rating{sortIndicator("avgRating")}
                    </TableHead>
                    <TableHead
                      className="cursor-pointer select-none text-right"
                      onClick={() => toggleSort("shareCount")}
                    >
                      Shares{sortIndicator("shareCount")}
                    </TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedArticles.map((article) => (
                    <>
                      <TableRow
                        key={article._id}
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() =>
                          setExpandedId(
                            expandedId === article._id ? null : article._id
                          )
                        }
                      >
                        <TableCell className="font-medium max-w-[220px] truncate">
                          {expandedId === article._id ? "▼ " : "▶ "}
                          {article.title}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {article.domainName}
                        </TableCell>
                        <TableCell className="text-right">{article.viewCount}</TableCell>
                        <TableCell className="text-right">{article.likeCount}</TableCell>
                        <TableCell className="text-right">
                          {article.avgRating > 0 ? article.avgRating.toFixed(1) : "-"}
                        </TableCell>
                        <TableCell className="text-right">{article.shareCount}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize">
                            {article.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                      {expandedId === article._id && (
                        <TableRow key={`${article._id}-detail`}>
                          <TableCell colSpan={7} className="bg-muted/30 p-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              {/* Engagement Funnel */}
                              <div>
                                <p className="text-sm font-medium mb-3">Engagement Funnel</p>
                                <div className="space-y-2">
                                  {(
                                    [
                                      { label: "Clicked", value: article.engagementFunnel.clicked, color: CLEVR_COLORS.tealBlue },
                                      { label: "Partial", value: article.engagementFunnel.partial, color: CLEVR_COLORS.warmTan },
                                      { label: "Full", value: article.engagementFunnel.full, color: CLEVR_COLORS.mediumTeal },
                                      { label: "Shared", value: article.engagementFunnel.shared, color: CLEVR_COLORS.coralPink },
                                    ] as const
                                  ).map((step) => {
                                    const maxVal = Math.max(
                                      article.engagementFunnel.clicked,
                                      1
                                    );
                                    const pct = (step.value / maxVal) * 100;
                                    return (
                                      <div key={step.label} className="flex items-center gap-2">
                                        <span className="text-xs w-14 text-muted-foreground">
                                          {step.label}
                                        </span>
                                        <div className="flex-1 h-5 bg-muted rounded overflow-hidden">
                                          <div
                                            className="h-full rounded transition-all"
                                            style={{
                                              width: `${pct}%`,
                                              backgroundColor: step.color,
                                              minWidth: step.value > 0 ? "8px" : "0",
                                            }}
                                          />
                                        </div>
                                        <span className="text-xs w-8 text-right font-medium">
                                          {step.value}
                                        </span>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* Reaction Breakdown */}
                              <div>
                                <p className="text-sm font-medium mb-3">Reactions</p>
                                {Object.keys(article.reactionBreakdown).length === 0 ? (
                                  <p className="text-xs text-muted-foreground">No reactions yet.</p>
                                ) : (
                                  <div className="flex flex-wrap gap-2">
                                    {Object.entries(article.reactionBreakdown).map(
                                      ([reaction, count]) => {
                                        const chip =
                                          REACTION_CHIPS[
                                            reaction as keyof typeof REACTION_CHIPS
                                          ];
                                        return (
                                          <Badge
                                            key={reaction}
                                            variant="outline"
                                            className="text-xs"
                                            style={{
                                              borderColor: chip?.color ?? CLEVR_COLORS.coolGray,
                                              color: chip?.color ?? CLEVR_COLORS.coolGray,
                                            }}
                                          >
                                            {chip?.label ?? reaction}: {count}
                                          </Badge>
                                        );
                                      }
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Difficulty feedback */}
                            {((article.reactionBreakdown["tooBasic"] ?? 0) > 0 ||
                              (article.reactionBreakdown["tooAdvanced"] ?? 0) > 0) && (
                              <div className="mt-4 p-3 rounded border border-dashed border-muted-foreground/30">
                                <p className="text-xs font-medium text-muted-foreground mb-1">
                                  Difficulty Feedback
                                </p>
                                <div className="flex gap-4 text-sm">
                                  {(article.reactionBreakdown["tooBasic"] ?? 0) > 0 && (
                                    <span style={{ color: REACTION_CHIPS.tooBasic.color }}>
                                      Too Basic: {article.reactionBreakdown["tooBasic"]}
                                    </span>
                                  )}
                                  {(article.reactionBreakdown["tooAdvanced"] ?? 0) > 0 && (
                                    <span style={{ color: REACTION_CHIPS.tooAdvanced.color }}>
                                      Too Advanced: {article.reactionBreakdown["tooAdvanced"]}
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}
                          </TableCell>
                        </TableRow>
                      )}
                    </>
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
