import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery, useMutation } from "convex/react";
import { useNavigate } from "@tanstack/react-router";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { BookmarkButton } from "@/components/engagement/bookmark-button";
import { ArticleDetail } from "@/components/articles/article-detail";
import { proxyImageUrl } from "@/lib/image-proxy";
import { isArticleRead } from "@/lib/engagement";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  COMPLEXITY_LEVELS,
  TEMPLATES,
} from "@/lib/constants";
import {
  Code,
  Palette,
  TestTube,
  Brain,
  Server,
  Layers,
  Eye,
  Gauge,
  Users,
  X,
  Clock,
  Bell,
  BellOff,
  Plus,
  GraduationCap,
  ChevronDown,
  AlertTriangle,
} from "lucide-react";

// Map icon string names to components
const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Code,
  Palette,
  TestTube,
  Brain,
  Server,
  Layers,
  Eye,
  Gauge,
  Users,
};

type Difficulty = "beginner" | "intermediate" | "expert";
type TemplateType = "tutorial" | "quickTip" | "article" | "toolReview" | "podcast" | "video" | "newsletter";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function formatRelativeDate(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days > 30) {
    const d = new Date(timestamp);
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  }
  if (days > 0) return `${days}d ago`;
  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (hours > 0) return `${hours}h ago`;
  return "Just now";
}

function DomainSubscribeButton({ domainId }: { domainId: string }) {
  const isSubscribed = useQuery(
    api.subscriptions.isSubscribed,
    { targetType: "domain" as const, targetId: domainId }
  );
  const subscribe = useMutation(api.subscriptions.subscribe);
  const unsubscribe = useMutation(api.subscriptions.unsubscribe);

  const handleClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      if (isSubscribed) {
        await unsubscribe({ targetType: "domain", targetId: domainId });
      } else {
        await subscribe({
          targetType: "domain",
          targetId: domainId,
          channels: ["inApp"],
        });
      }
    } catch (err) {
      console.error("Subscription error:", err);
    }
  };

  return (
    <button
      onClick={handleClick}
      className={`group/bell relative p-1.5 rounded-full transition-all ${
        isSubscribed
          ? "bg-clevr-medium-teal/15 text-clevr-medium-teal hover:bg-red-50 hover:text-red-400"
          : "text-muted-foreground/40 hover:text-clevr-medium-teal hover:bg-clevr-medium-teal/10"
      }`}
      title={isSubscribed ? "Unsubscribe from updates" : "Subscribe to get notified about new content"}
    >
      {isSubscribed ? (
        <>
          <Bell className="h-4 w-4 fill-current group-hover/bell:hidden" />
          <BellOff className="h-4 w-4 hidden group-hover/bell:block" />
        </>
      ) : (
        <Bell className="h-4 w-4" />
      )}
    </button>
  );
}

// F-17: Curator avatars for a domain card
function DomainCuratorAvatars({ domainId }: { domainId: string }) {
  const curators = useQuery(
    api.users.getCuratorsForDomain,
    { domainId: domainId as Id<"domains"> }
  );

  if (!curators || curators.length === 0) return null;

  const visible = curators.slice(0, 3);

  return (
    <TooltipProvider>
      <div className="flex items-center -space-x-1.5 mt-1">
        {visible.map((curator: { _id: string; name?: string; avatarUrl?: string; email?: string }) => (
          <Tooltip key={curator._id}>
            <TooltipTrigger asChild>
              <div
                className="h-5 w-5 rounded-full border border-white bg-clevr-medium-teal flex items-center justify-center overflow-hidden cursor-default"
              >
                {curator.avatarUrl ? (
                  <img
                    src={curator.avatarUrl}
                    alt={curator.name ?? ""}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-[8px] font-bold text-white">
                    {(curator.name ?? curator.email ?? "?").charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">
              {curator.name ?? curator.email ?? "Unknown"}
            </TooltipContent>
          </Tooltip>
        ))}
        {curators.length > 3 && (
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="h-5 w-5 rounded-full border border-white bg-clevr-cool-gray flex items-center justify-center cursor-default">
                <span className="text-[8px] font-bold text-clevr-dark-navy">
                  +{curators.length - 3}
                </span>
              </div>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">
              {curators.slice(3).map((c: { name?: string; email?: string }) => c.name ?? c.email ?? "Unknown").join(", ")}
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    </TooltipProvider>
  );
}

function SuggestContentDialog({ domains }: { domains: { _id: string; name: string }[] | undefined }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [note, setNote] = useState("");
  const [domainId, setDomainId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const submitSuggestion = useMutation(api.submissions.submit);

  const handleSubmit = async () => {
    if (!url.trim()) return;
    setSubmitting(true);
    try {
      await submitSuggestion({
        url: url.trim(),
        note: note.trim() || undefined,
        suggestedDomainId: domainId ? (domainId as Id<"domains">) : undefined,
      });
      setUrl("");
      setNote("");
      setDomainId("");
      setOpen(false);
    } catch (err) {
      console.error("Submit error:", err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5">
          <Plus className="h-4 w-4" />
          Suggest Content
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Suggest Content</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <p className="text-body-sm text-muted-foreground">
            Found a great article or resource? Submit it for review by our content curators.
          </p>
          <div>
            <Label>URL *</Label>
            <Input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>
          <div>
            <Label>Note (optional)</Label>
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Why is this worth reading?"
              rows={2}
            />
          </div>
          <div>
            <Label>Suggested Domain (optional)</Label>
            <Select value={domainId} onValueChange={setDomainId}>
              <SelectTrigger>
                <SelectValue placeholder="Select domain" />
              </SelectTrigger>
              <SelectContent>
                {(domains ?? []).map((d) => (
                  <SelectItem key={d._id} value={d._id}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            onClick={handleSubmit}
            disabled={!url.trim() || submitting}
            className="w-full bg-clevr-dark-navy hover:bg-clevr-deep-teal text-white"
          >
            {submitting ? "Submitting..." : "Submit Suggestion"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * F-01: Group domains by the text before the first `/`.
 * Domains without `/` appear as top-level items.
 */
type DomainEntry = {
  _id: string;
  name: string;
  slug: string;
  icon?: string;
  color?: string;
  description?: string;
};

type DomainGroup = {
  groupName: string | null;
  domains: DomainEntry[];
};

function groupDomainsByCategory(domains: DomainEntry[]): DomainGroup[] {
  const groups = new Map<string | null, DomainEntry[]>();

  for (const domain of domains) {
    const slashIdx = domain.name.indexOf("/");
    if (slashIdx > 0) {
      const groupName = domain.name.substring(0, slashIdx).trim();
      if (!groups.has(groupName)) {
        groups.set(groupName, []);
      }
      groups.get(groupName)!.push(domain);
    } else {
      if (!groups.has(null)) {
        groups.set(null, []);
      }
      groups.get(null)!.push(domain);
    }
  }

  const result: DomainGroup[] = [];

  // Top-level domains first
  const topLevel = groups.get(null);
  if (topLevel) {
    result.push({ groupName: null, domains: topLevel });
  }

  // Grouped domains
  for (const [groupName, groupDomains] of groups) {
    if (groupName !== null) {
      result.push({ groupName, domains: groupDomains });
    }
  }

  return result;
}

export const Route = createFileRoute("/_app/explore")({ component: ExplorePage });

function ExplorePage() {
  const navigate = useNavigate();

  // Read filters from URL params
  const searchParams = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
  const domainFilter = searchParams.get("domain") || "all";
  const difficultyFilter = (searchParams.get("difficulty") || "all") as
    | Difficulty
    | "all";
  const templateFilter = (searchParams.get("template") || "all") as
    | TemplateType
    | "all";
  const sortBy = searchParams.get("sort") || "newest";

  // Article detail modal
  const articleParam = searchParams.get("article");
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(
    articleParam
  );

  // F-01: Track collapsed domain groups
  const [collapsedDomainGroups, setCollapsedDomainGroups] = useState<Set<string>>(new Set());

  const toggleDomainGroup = (groupName: string) => {
    setCollapsedDomainGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupName)) {
        next.delete(groupName);
      } else {
        next.add(groupName);
      }
      return next;
    });
  };

  // Fetch data
  const domains = useQuery(api.domains.list);
  const bookmarkedIds = useQuery(api.bookmarks.getMyBookmarkedIds);
  const bookmarkedSet = useMemo(
    () => new Set((bookmarkedIds ?? []).map((id: Id<"articles">) => id.toString())),
    [bookmarkedIds]
  );

  // Resolve domainFilter: could be a Convex ID or a slug from URL
  const resolvedDomainId = useMemo(() => {
    if (domainFilter === "all" || !domains) return undefined;
    // Check if it's already a valid domain ID
    if ((domains as DomainEntry[]).some((d) => d._id === domainFilter)) {
      return domainFilter as Id<"domains">;
    }
    // Otherwise treat it as a slug and look up the ID
    const bySlug = (domains as DomainEntry[]).find(
      (d) => d.slug === domainFilter
    );
    return bySlug ? (bySlug._id as Id<"domains">) : undefined;
  }, [domainFilter, domains]);

  const articles = useQuery(
    api.articles.list,
    domains === undefined
      ? "skip"
      : {
          ...(resolvedDomainId ? { domainId: resolvedDomainId } : {}),
          ...(difficultyFilter !== "all"
            ? { difficulty: difficultyFilter }
            : {}),
          status: "published" as const,
        }
  );

  // Fetch featured learning paths for EXP-04
  const learningPaths = useQuery(api.learningPaths.list, { status: "active", limit: 4 });

  // Build domain map
  const domainMap = useMemo(
    () => {
      const m = new Map<string, DomainEntry>();
      for (const d of (domains ?? []) as DomainEntry[]) {
        m.set(d._id, d);
      }
      return m;
    },
    [domains]
  );

  // Count articles per domain
  const allArticles = useQuery(api.articles.list, { status: "published" as const });
  const domainCounts = useMemo(() => {
    const counts = new Map<string, number>();
    (allArticles ?? []).forEach(
      (a: { domainId: string }) => {
        counts.set(a.domainId, (counts.get(a.domainId) || 0) + 1);
      }
    );
    return counts;
  }, [allArticles]);

  // B-07: Fetch high-severity flags for displayed articles
  const articleIds = useMemo(
    () => (articles ?? []).map((a: { _id: string }) => a._id as Id<"articles">),
    [articles]
  );
  const highSeverityFlags = useQuery(
    api.resourceTasks.getHighSeverityFlags,
    articleIds.length > 0 ? { articleIds } : "skip"
  );
  const highSeveritySet = useMemo(
    () => new Set(highSeverityFlags ?? []),
    [highSeverityFlags]
  );

  // Read/opened state — dims cards the user has already engaged with.
  const interactions = useQuery(
    api.interactions.getMyInteractions,
    articleIds.length > 0 ? { articleIds } : "skip"
  );
  const readSet = useMemo(() => {
    const s = new Set<string>();
    if (interactions) {
      for (const [id, interaction] of Object.entries(interactions)) {
        if (isArticleRead(interaction)) s.add(id);
      }
    }
    return s;
  }, [interactions]);

  // Map legacy template types to new equivalents for filtering
  const LEGACY_TYPE_MAP: Record<string, string> = {
    deepDive: "article",
    externalLink: "article",
    blog: "article",
  };

  // Apply template filter and sorting client-side
  const filteredArticles = useMemo(() => {
    let result = [...(articles ?? [])];

    if (templateFilter !== "all") {
      result = result.filter(
        (a: { templateType: string }) => {
          const resolved = LEGACY_TYPE_MAP[a.templateType] ?? a.templateType;
          return resolved === templateFilter;
        }
      );
    }

    result.sort(
      (
        a: { createdAt: number; viewCount?: number; avgRating?: number },
        b: { createdAt: number; viewCount?: number; avgRating?: number }
      ) => {
        switch (sortBy) {
          case "popular":
            return (b.viewCount ?? 0) - (a.viewCount ?? 0);
          case "rated":
            return (b.avgRating ?? 0) - (a.avgRating ?? 0);
          case "newest":
          default:
            return b.createdAt - a.createdAt;
        }
      }
    );

    return result;
  }, [articles, templateFilter, sortBy]);

  // F-01: Group domains by category for cards
  const domainGroups = useMemo(
    () => groupDomainsByCategory((domains ?? []) as DomainEntry[]),
    [domains]
  );

  function updateFilter(key: string, value: string) {
    const params = new URLSearchParams(window.location.search);
    if (value === "all" || value === "newest") {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    window.location.href = `/explore?${params.toString()}`;
  }

  function clearFilters() {
    window.location.href = "/explore";
  }

  function openArticle(id: string) {
    setSelectedArticleId(id);
    const params = new URLSearchParams(window.location.search);
    params.set("article", id);
    window.location.href = `/explore?${params.toString()}`;
  }

  function closeArticle() {
    setSelectedArticleId(null);
    const params = new URLSearchParams(window.location.search);
    params.delete("article");
    window.location.href = `/explore?${params.toString()}`;
  }

  const hasActiveFilters =
    domainFilter !== "all" ||
    difficultyFilter !== "all" ||
    templateFilter !== "all" ||
    sortBy !== "newest";

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-heading-lg text-clevr-dark-navy">Explore</h1>
          <p className="text-body-sm text-muted-foreground mt-1">
            Browse articles across all knowledge domains
          </p>
        </div>
        <SuggestContentDialog domains={domains as { _id: string; name: string }[] | undefined} />
      </div>

      {/* EXP-04: Featured 101s / Learning Paths */}
      {learningPaths && learningPaths.length > 0 && domainFilter === "all" && (
        <div className="rounded-lg border-2 border-clevr-medium-teal/30 bg-gradient-to-r from-clevr-deep-teal/5 to-clevr-medium-teal/10 p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-clevr-deep-teal" />
              <h2 className="text-heading-sm text-clevr-dark-navy font-semibold">
                101 Learning Paths
              </h2>
              <Badge className="bg-clevr-medium-teal text-white text-tiny">
                1-2 day intro paths
              </Badge>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => { window.location.href = "/101s"; }}
              className="text-clevr-teal-blue text-body-sm"
            >
              View all
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {learningPaths.slice(0, 4).map(
              (path: {
                _id: string;
                name: string;
                description?: string;
                domainName: string;
                domainColor?: string;
                itemCount: number;
                estimatedDuration?: number;
              }) => (
                <button
                  key={path._id}
                  onClick={() => { window.location.href = `/101s/${path._id}`; }}
                  className="bg-white rounded-lg p-3 text-left shadow-sm hover:shadow-md transition-shadow border-l-3"
                  style={{ borderLeftColor: path.domainColor ?? "#94B8BF", borderLeftWidth: "3px" }}
                >
                  <h3 className="text-body-sm font-semibold text-clevr-dark-navy line-clamp-1 mb-1">
                    {path.name}
                  </h3>
                  <p className="text-tiny text-muted-foreground line-clamp-1 mb-2">
                    {path.domainName}
                  </p>
                  <div className="flex items-center gap-2 text-tiny text-muted-foreground">
                    <span>{path.itemCount} articles</span>
                    {path.estimatedDuration && (
                      <span>
                        {path.estimatedDuration < 60
                          ? `${path.estimatedDuration}m`
                          : `${Math.floor(path.estimatedDuration / 60)}h`}
                      </span>
                    )}
                  </div>
                </button>
              )
            )}
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <Select
          value={domainFilter}
          onValueChange={(v) => updateFilter("domain", v)}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All Domains" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Domains</SelectItem>
            {(domains ?? []).map(
              (d: { _id: string; name: string }) => (
                <SelectItem key={d._id} value={d._id}>
                  {d.name}
                </SelectItem>
              )
            )}
          </SelectContent>
        </Select>

        <Select
          value={difficultyFilter}
          onValueChange={(v) => updateFilter("difficulty", v)}
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="All Levels" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Levels</SelectItem>
            {(
              Object.entries(COMPLEXITY_LEVELS) as [Difficulty, { label: string }][]
            ).map(([key, cfg]) => (
              <SelectItem key={key} value={key}>
                {cfg.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={templateFilter}
          onValueChange={(v) => updateFilter("template", v)}
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="All Types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {(
              Object.entries(TEMPLATES) as [TemplateType, { label: string }][]
            ).map(([key, cfg]) => (
              <SelectItem key={key} value={key}>
                {cfg.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={sortBy}
          onValueChange={(v) => updateFilter("sort", v)}
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Newest</SelectItem>
            <SelectItem value="popular">Most Popular</SelectItem>
            <SelectItem value="rated">Highest Rated</SelectItem>
          </SelectContent>
        </Select>

        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="text-muted-foreground"
          >
            <X className="h-4 w-4 mr-1" />
            Clear Filters
          </Button>
        )}
      </div>

      {/* Content Type Filter Chips */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => updateFilter("template", "all")}
          className={`inline-flex items-center rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
            templateFilter === "all"
              ? "bg-clevr-dark-navy text-white"
              : "bg-clevr-light-gray text-clevr-dark-navy hover:bg-clevr-cool-gray/40"
          }`}
        >
          All Types
        </button>
        {(
          Object.entries(TEMPLATES) as [TemplateType, { label: string; color: string }][]
        ).map(([key, cfg]) => (
          <button
            key={key}
            onClick={() => updateFilter("template", key)}
            className={`inline-flex items-center rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
              templateFilter === key
                ? "text-white"
                : "bg-clevr-light-gray text-clevr-dark-navy hover:bg-clevr-cool-gray/40"
            }`}
            style={
              templateFilter === key
                ? { backgroundColor: cfg.color }
                : undefined
            }
          >
            {cfg.label}
          </button>
        ))}
      </div>

      {/* F-01: Domain Cards grouped by main category */}
      {domainFilter === "all" && domains && (
        <div className="space-y-4">
          {domainGroups.map((group) => {
            const isGroupCollapsed = group.groupName ? collapsedDomainGroups.has(group.groupName) : false;

            return (
              <div key={group.groupName ?? "__top"}>
                {/* Group header (only for named groups) */}
                {group.groupName && (
                  <button
                    onClick={() => toggleDomainGroup(group.groupName!)}
                    className="flex items-center gap-2 mb-2 text-body-sm font-semibold text-clevr-slate-blue hover:text-clevr-dark-navy transition-colors"
                  >
                    <ChevronDown
                      className={`h-4 w-4 transition-transform ${isGroupCollapsed ? "-rotate-90" : ""}`}
                    />
                    {group.groupName}
                    <span className="text-tiny font-normal text-muted-foreground">
                      ({group.domains.length})
                    </span>
                  </button>
                )}

                {/* Domain cards grid */}
                {!isGroupCollapsed && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {group.domains.map((domain) => {
                      const IconComponent = domain.icon
                        ? ICON_MAP[domain.icon]
                        : undefined;
                      const count = domainCounts.get(domain._id) ?? 0;
                      // For grouped domains, show just the part after the slash
                      const displayName = group.groupName
                        ? domain.name.substring(domain.name.indexOf("/") + 1).trim()
                        : domain.name;
                      return (
                        <button
                          key={domain._id}
                          onClick={() => updateFilter("domain", domain._id)}
                          className="bg-white rounded-lg shadow-card hover:shadow-card-hover transition-shadow p-4 text-left border-t-4"
                          style={{ borderTopColor: domain.color ?? "#B1BEC4" }}
                        >
                          <div className="flex items-center gap-2 mb-2">
                            {IconComponent && (
                              <IconComponent className="h-5 w-5 text-clevr-slate-blue" />
                            )}
                            <span className="text-body-sm font-semibold text-clevr-dark-navy truncate flex-1">
                              {displayName}
                            </span>
                            <DomainSubscribeButton domainId={domain._id} />
                          </div>
                          <p className="text-tiny text-muted-foreground">
                            {count} {count === 1 ? "article" : "articles"}
                          </p>
                          {/* F-17: Curator avatars */}
                          <DomainCuratorAvatars domainId={domain._id} />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Article Grid */}
      {articles === undefined ? (
        // Loading skeleton
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="bg-white rounded-lg shadow-card p-5 animate-pulse"
            >
              <div className="h-4 bg-clevr-light-gray rounded w-3/4 mb-3" />
              <div className="h-3 bg-clevr-light-gray rounded w-full mb-2" />
              <div className="h-3 bg-clevr-light-gray rounded w-2/3 mb-4" />
              <div className="flex gap-2">
                <div className="h-5 bg-clevr-light-gray rounded-full w-16" />
                <div className="h-5 bg-clevr-light-gray rounded-full w-20" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredArticles.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-muted-foreground">No articles found</p>
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="mt-2 text-clevr-teal-blue"
            >
              Clear filters
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredArticles.map(
            (article: {
              _id: string;
              title: string;
              description?: string;
              coverImage?: string;
              domainId: string;
              difficulty: Difficulty;
              templateType: string;
              estimatedReadTime: number;
              url: string;
              viewCount?: number;
              avgRating?: number;
              createdAt: number;
            }) => {
              const domain = domainMap.get(article.domainId);
              const diffConfig = COMPLEXITY_LEVELS[article.difficulty];
              const resolvedTemplate = (LEGACY_TYPE_MAP[article.templateType] ?? article.templateType) as TemplateType;
              const templateConfig = TEMPLATES[resolvedTemplate];
              const isUnderReview = highSeveritySet.has(article._id);
              const isRead = readSet.has(article._id);

              return (
                <div
                  key={article._id}
                  onClick={() => openArticle(article._id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") openArticle(article._id); }}
                  className={`group rounded-lg shadow-card hover:shadow-card-hover transition-all text-left border-l-4 overflow-hidden relative cursor-pointer ${
                    isRead ? "bg-clevr-light-gray/50 opacity-70 hover:opacity-100" : "bg-white"
                  }`}
                  style={{
                    borderLeftColor: domain?.color ?? "#B1BEC4",
                  }}
                >
                  {article.createdAt > Date.now() - SEVEN_DAYS_MS && (
                    <span className="absolute top-2 left-2 z-10 inline-flex items-center rounded-full bg-green-500 px-2 py-0.5 text-[10px] font-bold uppercase text-white shadow-sm">
                      NEW
                    </span>
                  )}
                  {/* B-07: Under review badge for high-severity reported articles */}
                  {isUnderReview && (
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="absolute top-2 left-2 z-10 inline-flex items-center gap-1 rounded-full bg-amber-100 border border-amber-300 px-2 py-0.5 text-[10px] font-semibold text-amber-800 shadow-sm"
                            style={article.createdAt > Date.now() - SEVEN_DAYS_MS ? { top: "2rem" } : undefined}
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
                  <div className={`absolute top-2 right-2 z-10 transition-opacity ${bookmarkedSet.has(article._id) ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}>
                    <BookmarkButton
                      articleId={article._id as Id<"articles">}
                      isBookmarked={bookmarkedSet.has(article._id)}
                      size="sm"
                    />
                  </div>
                  {article.coverImage && (
                    <img
                      src={proxyImageUrl(article.coverImage)}
                      alt=""
                      className="w-full h-40 object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = "none";
                      }}
                    />
                  )}
                  <div className="p-5">
                  <h3 className="text-body font-semibold text-clevr-dark-navy line-clamp-2 mb-2">
                    {article.title}
                  </h3>
                  {article.description && (
                    <p className="text-body-sm text-muted-foreground line-clamp-2 mb-3">
                      {article.description}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    {domain && (
                      <Badge
                        variant="outline"
                        className="text-tiny"
                        style={{
                          borderColor: domain.color ?? "#B1BEC4",
                          color: domain.color ?? "#B1BEC4",
                        }}
                      >
                        {domain.name}
                      </Badge>
                    )}
                    <Badge
                      className="text-tiny"
                      style={{
                        backgroundColor: diffConfig.color,
                        color: "#fff",
                        border: "none",
                      }}
                    >
                      {diffConfig.label}
                    </Badge>
                    {templateConfig && (
                      <Badge variant="secondary" className="text-tiny">
                        {templateConfig.label}
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-tiny text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {article.estimatedReadTime} min
                    </span>
                    <span>{formatRelativeDate(article.createdAt)}</span>
                    {(article.viewCount ?? 0) > 0 && (
                      <span className="flex items-center gap-1">
                        <Eye className="h-3 w-3" />
                        {article.viewCount}
                      </span>
                    )}
                  </div>
                  </div>
                </div>
              );
            }
          )}
        </div>
      )}

      {/* Article Detail Modal */}
      <ArticleDetail
        articleId={selectedArticleId as Id<"articles"> | null}
        onClose={closeArticle}
      />
    </div>
  );
}
