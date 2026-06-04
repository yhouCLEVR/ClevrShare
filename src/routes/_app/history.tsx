import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArticleDetail } from "@/components/articles/article-detail";
import { TrafficLightRing } from "@/components/engagement/traffic-light-ring";
import {
  History,
  BookOpen,
  CheckCircle,
  Star,
  Search,
  Clock,
  ClipboardList,
  Play,
  ArrowRight,
  BarChart3,
  TrendingUp,
  GraduationCap,
  Timer,
  Undo2,
} from "lucide-react";

type EngagementLevel = "none" | "clicked" | "partial" | "full";
type StatsPeriod = "this_month" | "last_month" | "this_year" | "all_time";

const ENGAGEMENT_LABELS: Record<EngagementLevel, string> = {
  none: "Not Started",
  clicked: "Clicked",
  partial: "Partial",
  full: "Completed",
};

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getPeriodBounds(period: StatsPeriod): { start: number; end: number } {
  const now = new Date();
  switch (period) {
    case "this_month": {
      const start = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
      return { start, end: now.getTime() };
    }
    case "last_month": {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime();
      const end = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
      return { start, end };
    }
    case "this_year": {
      const start = new Date(now.getFullYear(), 0, 1).getTime();
      return { start, end: now.getTime() };
    }
    case "all_time":
    default:
      return { start: 0, end: now.getTime() };
  }
}

const PERIOD_LABELS: Record<StatsPeriod, string> = {
  this_month: "This Month",
  last_month: "Last Month",
  this_year: "This Year",
  all_time: "All Time",
};

export const Route = createFileRoute("/_app/history")({ component: HistoryPage });

function HistoryPage() {
  const [filter, setFilter] = useState("all");
  const [searchText, setSearchText] = useState("");
  const [selectedArticleId, setSelectedArticleId] =
    useState<Id<"articles"> | null>(null);
  // HIS-01: Statistics period filter
  const [statsPeriod, setStatsPeriod] = useState<StatsPeriod>("this_month");

  const interactions = useQuery(api.interactions.listMyInteractions);
  const assignments = useQuery(api.assignments.getByUser);
  const domains = useQuery(api.domains.list);
  // HIS-01: Learning path summary for path completion stats
  const learningPathSummary = useQuery(api.learningPathProgress.getUserPathSummary);

  // Build domain map
  const domainMap = useMemo(() => {
    const m = new Map<string, { name: string; color?: string }>();
    if (domains) {
      for (const d of domains as {
        _id: string;
        name: string;
        color?: string;
      }[]) {
        m.set(d._id, { name: d.name, color: d.color });
      }
    }
    return m;
  }, [domains]);

  // Fetch all articles referenced in interactions
  const articleIds = useMemo(() => {
    if (!interactions) return [];
    return interactions.map(
      (i: { articleId: Id<"articles"> }) => i.articleId
    );
  }, [interactions]);

  const articlesData = useQuery(
    api.interactions.getMyInteractions,
    articleIds.length > 0 ? { articleIds } : "skip"
  );

  // Fetch actual article details for titles/domains
  const articlesList = useQuery(
    api.articles.list,
    { limit: 200 }
  );

  const articleMap = useMemo(() => {
    const m = new Map<
      string,
      {
        title: string;
        domainId: string;
        estimatedReadTime: number;
        url: string;
      }
    >();
    if (articlesList) {
      for (const a of articlesList as {
        _id: string;
        title: string;
        domainId: string;
        estimatedReadTime: number;
        url: string;
      }[]) {
        m.set(a._id, {
          title: a.title,
          domainId: a.domainId,
          estimatedReadTime: a.estimatedReadTime,
          url: a.url,
        });
      }
    }
    return m;
  }, [articlesList]);

  // Build enriched history entries
  const historyEntries = useMemo(() => {
    if (!interactions) return [];
    return interactions
      .map(
        (i: {
          _id: string;
          articleId: string;
          engagementLevel: EngagementLevel;
          rating?: number;
          liked?: boolean;
          shared?: boolean;
          updatedAt: number;
          createdAt: number;
        }) => {
          const article = articleMap.get(i.articleId);
          if (!article) return null;
          const domain = domainMap.get(article.domainId);
          return {
            ...i,
            articleTitle: article.title,
            domainName: domain?.name ?? "Unknown",
            domainColor: domain?.color,
            estimatedReadTime: article.estimatedReadTime,
          };
        }
      )
      .filter(Boolean) as Array<{
      _id: string;
      articleId: string;
      engagementLevel: EngagementLevel;
      rating?: number;
      liked?: boolean;
      shared?: boolean;
      updatedAt: number;
      createdAt: number;
      articleTitle: string;
      domainName: string;
      domainColor?: string;
      estimatedReadTime: number;
    }>;
  }, [interactions, articleMap, domainMap]);

  // Apply filters
  const filteredEntries = useMemo(() => {
    let entries = [...historyEntries];

    // Search
    if (searchText.trim()) {
      const lower = searchText.toLowerCase();
      entries = entries.filter(
        (e) =>
          e.articleTitle.toLowerCase().includes(lower) ||
          e.domainName.toLowerCase().includes(lower)
      );
    }

    // Filter by tab
    switch (filter) {
      case "completed":
        entries = entries.filter((e) => e.engagementLevel === "full");
        break;
      case "in_progress":
        entries = entries.filter(
          (e) =>
            e.engagementLevel === "clicked" || e.engagementLevel === "partial"
        );
        break;
      case "rated":
        entries = entries.filter((e) => e.rating && e.rating > 0);
        break;
    }

    return entries.sort((a, b) => b.updatedAt - a.updatedAt);
  }, [historyEntries, filter, searchText]);

  // Stats (for quick summary cards)
  const stats = useMemo(() => {
    if (!historyEntries) return { total: 0, full: 0, avgRating: 0 };
    const total = historyEntries.length;
    const full = historyEntries.filter(
      (e) => e.engagementLevel === "full"
    ).length;
    const rated = historyEntries.filter(
      (e) => e.rating && e.rating > 0
    );
    const avgRating =
      rated.length > 0
        ? rated.reduce((sum, e) => sum + (e.rating ?? 0), 0) / rated.length
        : 0;
    return { total, full, avgRating };
  }, [historyEntries]);

  // HIS-01: Period-filtered statistics
  const periodStats = useMemo(() => {
    const { start, end } = getPeriodBounds(statsPeriod);
    const periodEntries = historyEntries.filter(
      (e) => e.updatedAt >= start && e.updatedAt < end
    );

    const articlesRead = periodEntries.filter(
      (e) => e.engagementLevel !== "none"
    ).length;
    const fullyEngaged = periodEntries.filter(
      (e) => e.engagementLevel === "full"
    ).length;
    const totalReadingTime = periodEntries.reduce(
      (sum, e) => {
        // Calculate reading time credit based on engagement level
        const readTime = e.estimatedReadTime ?? 0;
        switch (e.engagementLevel) {
          case "full": return sum + readTime;
          case "partial": return sum + readTime * 0.5;
          case "clicked": return sum + readTime * 0.1;
          default: return sum;
        }
      },
      0
    );

    // Paths completed in period
    let pathsCompleted = 0;
    if (learningPathSummary) {
      pathsCompleted = learningPathSummary.filter(
        (p: { completionPercent: number }) => p.completionPercent === 100
      ).length;
    }

    // Domain breakdown for the period
    const domainBreakdown: Record<string, number> = {};
    for (const entry of periodEntries) {
      if (entry.engagementLevel !== "none") {
        domainBreakdown[entry.domainName] = (domainBreakdown[entry.domainName] ?? 0) + 1;
      }
    }

    return {
      articlesRead,
      fullyEngaged,
      totalReadingTime: Math.round(totalReadingTime),
      pathsCompleted,
      domainBreakdown,
    };
  }, [historyEntries, statsPeriod, learningPathSummary]);

  // Assignment mutations
  const updateAssignmentStatus = useMutation(api.assignments.updateStatus);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-heading-lg text-clevr-dark-navy flex items-center gap-2">
          <History className="h-6 w-6 text-clevr-medium-teal" />
          Learning History
        </h1>
        <p className="text-body-sm text-muted-foreground mt-1">
          Your engagement history and assignments
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6 text-center">
            <div className="flex items-center justify-center gap-2">
              <BookOpen className="h-5 w-5 text-clevr-medium-teal" />
              <p className="text-heading-lg text-clevr-dark-navy">
                {stats.total}
              </p>
            </div>
            <p className="text-tiny text-muted-foreground mt-1">
              Articles Engaged
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 text-center">
            <div className="flex items-center justify-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              <p className="text-heading-lg text-clevr-dark-navy">
                {stats.full}
              </p>
            </div>
            <p className="text-tiny text-muted-foreground mt-1">
              Full Engagements
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 text-center">
            <div className="flex items-center justify-center gap-2">
              <Star className="h-5 w-5 text-yellow-500" />
              <p className="text-heading-lg text-clevr-dark-navy">
                {stats.avgRating > 0 ? stats.avgRating.toFixed(1) : "--"}
              </p>
            </div>
            <p className="text-tiny text-muted-foreground mt-1">
              Avg Rating Given
            </p>
          </CardContent>
        </Card>
      </div>

      {/* HIS-01: Monthly/Yearly Statistics */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-heading-sm flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-clevr-medium-teal" />
              Statistics
            </CardTitle>
            <Select
              value={statsPeriod}
              onValueChange={(v) => setStatsPeriod(v as StatsPeriod)}
            >
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="this_month">This Month</SelectItem>
                <SelectItem value="last_month">Last Month</SelectItem>
                <SelectItem value="this_year">This Year</SelectItem>
                <SelectItem value="all_time">All Time</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
            <div className="text-center p-3 rounded-lg bg-clevr-light-gray">
              <div className="flex items-center justify-center gap-1.5 mb-1">
                <BookOpen className="h-4 w-4 text-clevr-medium-teal" />
              </div>
              <p className="text-heading-lg text-clevr-dark-navy">
                {periodStats.articlesRead}
              </p>
              <p className="text-tiny text-muted-foreground">Articles Read</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-clevr-light-gray">
              <div className="flex items-center justify-center gap-1.5 mb-1">
                <CheckCircle className="h-4 w-4 text-green-500" />
              </div>
              <p className="text-heading-lg text-clevr-dark-navy">
                {periodStats.fullyEngaged}
              </p>
              <p className="text-tiny text-muted-foreground">Fully Engaged</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-clevr-light-gray">
              <div className="flex items-center justify-center gap-1.5 mb-1">
                <Timer className="h-4 w-4 text-clevr-teal-blue" />
              </div>
              <p className="text-heading-lg text-clevr-dark-navy">
                {periodStats.totalReadingTime}
              </p>
              <p className="text-tiny text-muted-foreground">Minutes Spent</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-clevr-light-gray">
              <div className="flex items-center justify-center gap-1.5 mb-1">
                <GraduationCap className="h-4 w-4 text-clevr-deep-teal" />
              </div>
              <p className="text-heading-lg text-clevr-dark-navy">
                {periodStats.pathsCompleted}
              </p>
              <p className="text-tiny text-muted-foreground">Paths Completed</p>
            </div>
          </div>

          {/* Domain breakdown */}
          {Object.keys(periodStats.domainBreakdown).length > 0 && (
            <div>
              <p className="text-body-sm font-medium text-clevr-dark-navy mb-2">
                Reading by Domain
              </p>
              <div className="space-y-2">
                {Object.entries(periodStats.domainBreakdown)
                  .sort(([, a], [, b]) => b - a)
                  .map(([domainName, count]) => {
                    const maxCount = Math.max(
                      ...Object.values(periodStats.domainBreakdown)
                    );
                    const widthPercent =
                      maxCount > 0 ? (count / maxCount) * 100 : 0;
                    return (
                      <div key={domainName} className="flex items-center gap-3">
                        <span className="text-tiny text-muted-foreground min-w-[100px] truncate">
                          {domainName}
                        </span>
                        <div className="flex-1 bg-gray-100 rounded-full h-2">
                          <div
                            className="h-2 rounded-full bg-clevr-medium-teal transition-all"
                            style={{ width: `${widthPercent}%` }}
                          />
                        </div>
                        <span className="text-tiny font-medium text-clevr-dark-navy min-w-[24px] text-right">
                          {count}
                        </span>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* My Assignments Section */}
      {assignments && assignments.length > 0 && (
        <Card>
          <CardContent className="pt-6">
            <h3 className="text-heading-sm text-clevr-dark-navy mb-4 flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-clevr-medium-teal" />
              My Assignments
            </h3>
            <div className="space-y-3">
              {assignments
                .filter((a: { status: string }) => a.status !== "ignored")
                .map(
                (a: {
                  _id: string;
                  assignerName: string;
                  resourceTitle: string;
                  resourceType: string;
                  resourceId: string;
                  dueDate?: number;
                  status: string;
                  notes?: string;
                }) => (
                  <div
                    key={a._id}
                    className="flex items-center gap-4 p-3 rounded-lg border bg-white"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-body-sm font-medium text-clevr-dark-navy truncate">
                        {a.resourceTitle}
                      </p>
                      <p className="text-tiny text-muted-foreground">
                        Assigned by {a.assignerName}
                        {a.dueDate && ` - Due ${formatDate(a.dueDate)}`}
                      </p>
                      {a.notes && (
                        <p className="text-tiny text-muted-foreground mt-0.5 italic">
                          {a.notes}
                        </p>
                      )}
                    </div>
                    <Badge
                      variant="secondary"
                      className="text-tiny flex-shrink-0"
                    >
                      {a.resourceType === "article"
                        ? "Article"
                        : "Learning Path"}
                    </Badge>
                    {a.status === "assigned" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          updateAssignmentStatus({
                            id: a._id as Id<"assignments">,
                            newStatus: "in_progress",
                          })
                        }
                      >
                        <Play className="h-3 w-3 mr-1" />
                        Start
                      </Button>
                    )}
                    {a.status === "in_progress" && (
                      <>
                        {/* B-04: Undo Start */}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            updateAssignmentStatus({
                              id: a._id as Id<"assignments">,
                              newStatus: "assigned",
                            })
                          }
                        >
                          <Undo2 className="h-3 w-3 mr-1" />
                          Undo
                        </Button>
                        <Button
                          size="sm"
                          className="bg-green-600 hover:bg-green-700"
                          onClick={() =>
                            updateAssignmentStatus({
                              id: a._id as Id<"assignments">,
                              newStatus: "completed",
                            })
                          }
                        >
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Complete
                        </Button>
                      </>
                    )}
                    {a.status === "completed" && (
                      <Badge className="bg-green-100 text-green-800 text-tiny">
                        Completed
                      </Badge>
                    )}
                    {a.status === "overdue" && (
                      <>
                        <Badge className="bg-red-100 text-red-800 text-tiny">
                          Overdue
                        </Badge>
                        <Button
                          size="sm"
                          className="bg-green-600 hover:bg-green-700"
                          onClick={() =>
                            updateAssignmentStatus({
                              id: a._id as Id<"assignments">,
                              newStatus: "completed",
                            })
                          }
                        >
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Complete
                        </Button>
                      </>
                    )}
                  </div>
                )
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Search + Filter */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search history..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="pl-9"
          />
        </div>
        <Tabs value={filter} onValueChange={setFilter}>
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
            <TabsTrigger value="in_progress">In Progress</TabsTrigger>
            <TabsTrigger value="rated">Rated</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* History List */}
      {!interactions ? (
        <div className="py-8 text-center text-muted-foreground">Loading...</div>
      ) : filteredEntries.length === 0 ? (
        <div className="py-8 text-center text-muted-foreground">
          {searchText || filter !== "all"
            ? "No matching entries found."
            : "No engagement history yet. Start exploring articles!"}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredEntries.map((entry) => (
            <Card
              key={entry._id}
              className="cursor-pointer hover:shadow-card-hover transition-shadow"
              onClick={() =>
                setSelectedArticleId(entry.articleId as Id<"articles">)
              }
            >
              <CardContent className="py-4">
                <div className="flex items-center gap-4">
                  <TrafficLightRing
                    level={entry.engagementLevel}
                    shared={entry.shared ?? false}
                    size="md"
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="text-body-sm font-medium text-clevr-dark-navy truncate">
                      {entry.articleTitle}
                    </h4>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge
                        variant="outline"
                        className="text-tiny"
                        style={{
                          borderColor: entry.domainColor ?? "#B1BEC4",
                          color: entry.domainColor ?? "#B1BEC4",
                        }}
                      >
                        {entry.domainName}
                      </Badge>
                      <span className="text-tiny text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {entry.estimatedReadTime} min
                      </span>
                      {entry.rating && entry.rating > 0 && (
                        <span className="text-tiny text-muted-foreground flex items-center gap-1">
                          <Star className="h-3 w-3 text-yellow-500" />
                          {entry.rating}/5
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className="text-tiny text-muted-foreground">
                      {formatDate(entry.updatedAt)}
                    </span>
                    <Badge
                      variant="secondary"
                      className="text-tiny"
                    >
                      {ENGAGEMENT_LABELS[entry.engagementLevel]}
                    </Badge>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Article Detail Modal */}
      <ArticleDetail
        articleId={selectedArticleId}
        onClose={() => setSelectedArticleId(null)}
      />
    </div>
  );
}
