import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { ArticleDetail } from "@/components/articles/article-detail";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { COMPLEXITY_LEVELS, TEMPLATES } from "@/lib/constants";
import { useReadSet } from "@/lib/use-read-set";
import {
  ArrowLeft,
  Clock,
  Eye,
} from "lucide-react";
import { Link } from "@tanstack/react-router";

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

type Difficulty = "beginner" | "intermediate" | "expert";
type TemplateType = keyof typeof TEMPLATES;

// Map legacy template types to new equivalents
const LEGACY_TYPE_MAP: Record<string, string> = {
  deepDive: "article",
  externalLink: "article",
  blog: "article",
};

export const Route = createFileRoute("/_app/domains/$slug")({ component: DomainPage });

function DomainPage() {
  const { slug } = Route.useParams();

  const [difficultyFilter, setDifficultyFilter] = useState<Difficulty | "all">(
    "all"
  );
  const [templateFilter, setTemplateFilter] = useState<TemplateType | "all">(
    "all"
  );
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(
    null
  );

  // Read/opened state — dims sources the user has already engaged with.
  const readSet = useReadSet();

  // Look up domain by slug
  const domain = useQuery(api.domains.getBySlug, { slug });

  // EXP-05: Fetch domain curators/moderators
  const curators = useQuery(
    api.users.getCuratorsForDomain,
    domain ? { domainId: domain._id } : "skip"
  );

  // Fetch articles for this domain
  const articles = useQuery(
    api.articles.list,
    domain
      ? {
          domainId: domain._id,
          status: "published" as const,
          ...(difficultyFilter !== "all"
            ? { difficulty: difficultyFilter }
            : {}),
        }
      : "skip"
  );

  // Apply template filter client-side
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
      (a: { createdAt: number }, b: { createdAt: number }) =>
        b.createdAt - a.createdAt
    );
    return result;
  }, [articles, templateFilter]);

  if (domain === undefined) {
    return (
      <div className="animate-fade-in space-y-6">
        <div className="h-8 bg-clevr-light-gray rounded w-48 animate-pulse" />
        <div className="h-4 bg-clevr-light-gray rounded w-72 animate-pulse" />
      </div>
    );
  }

  if (domain === null) {
    return (
      <div className="animate-fade-in text-center py-16">
        <p className="text-muted-foreground mb-4">Domain not found</p>
        <Link
          to="/explore"
          className="text-clevr-teal-blue hover:underline text-body-sm"
        >
          Back to Explore
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <Link
          to="/explore"
          className="inline-flex items-center gap-1 text-body-sm text-muted-foreground hover:text-clevr-dark-navy transition-colors mb-3"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Explore
        </Link>
        <div
          className="rounded-lg p-6 border-l-4"
          style={{ borderLeftColor: domain.color ?? "#B1BEC4" }}
        >
          <h1 className="text-heading-lg text-clevr-dark-navy">
            {domain.name}
          </h1>
          {domain.description && (
            <p className="text-body-sm text-muted-foreground mt-1">
              {domain.description}
            </p>
          )}
          {/* EXP-05: Domain Moderators */}
          {curators && curators.length > 0 && (
            <div className="flex items-center gap-2 mt-3">
              <span className="text-tiny text-muted-foreground font-medium">Curated by:</span>
              <div className="flex items-center -space-x-2">
                {curators.slice(0, 5).map(
                  (curator: { _id: string; name?: string; avatarUrl?: string; email?: string }) => (
                    <div
                      key={curator._id}
                      className="relative h-7 w-7 rounded-full border-2 border-white bg-clevr-medium-teal flex items-center justify-center overflow-hidden"
                      title={curator.name ?? curator.email ?? "Unknown"}
                    >
                      {curator.avatarUrl ? (
                        <img
                          src={curator.avatarUrl}
                          alt={curator.name ?? ""}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-[10px] font-bold text-white">
                          {(curator.name ?? curator.email ?? "?").charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>
                  )
                )}
              </div>
              <span className="text-tiny text-muted-foreground">
                {curators.map((c: { name?: string; email?: string }) => c.name ?? c.email ?? "Unknown").join(", ")}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <Select
          value={difficultyFilter}
          onValueChange={(v) => setDifficultyFilter(v as Difficulty | "all")}
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="All Levels" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Levels</SelectItem>
            {(
              Object.entries(COMPLEXITY_LEVELS) as [
                Difficulty,
                { label: string },
              ][]
            ).map(([key, cfg]) => (
              <SelectItem key={key} value={key}>
                {cfg.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={templateFilter}
          onValueChange={(v) => setTemplateFilter(v as TemplateType | "all")}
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
      </div>

      {/* Article Grid */}
      {articles === undefined ? (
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
          <p className="text-muted-foreground">
            No articles found in this domain
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredArticles.map(
            (article: {
              _id: string;
              title: string;
              description?: string;
              difficulty: Difficulty;
              templateType: string;
              estimatedReadTime: number;
              url: string;
              viewCount?: number;
              createdAt: number;
            }) => {
              const diffConfig = COMPLEXITY_LEVELS[article.difficulty];
              const resolvedTemplate = (LEGACY_TYPE_MAP[article.templateType] ?? article.templateType) as TemplateType;
              const templateConfig = TEMPLATES[resolvedTemplate];
              const isRead = readSet.has(article._id);

              return (
                <button
                  key={article._id}
                  onClick={() => setSelectedArticleId(article._id)}
                  className={`rounded-lg shadow-card hover:shadow-card-hover transition-all text-left p-5 ${
                    isRead ? "bg-clevr-light-gray/50 opacity-70 hover:opacity-100" : "bg-white"
                  }`}
                >
                  <h3 className="text-body font-semibold text-clevr-dark-navy line-clamp-2 mb-2">
                    {article.title}
                  </h3>
                  {article.description && (
                    <p className="text-body-sm text-muted-foreground line-clamp-2 mb-3">
                      {article.description}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 mb-3">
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
                </button>
              );
            }
          )}
        </div>
      )}

      {/* Article Detail Modal */}
      <ArticleDetail
        articleId={selectedArticleId as Id<"articles"> | null}
        onClose={() => setSelectedArticleId(null)}
      />
    </div>
  );
}
