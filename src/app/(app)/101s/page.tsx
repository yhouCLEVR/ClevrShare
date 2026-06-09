"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import {
  Clock,
  BookOpen,
  Users,
  Sparkles,
  Code,
  Palette,
  TestTube,
  Brain,
  Server,
  Layers,
  Eye,
  Gauge,
  Bookmark,
  BookmarkCheck,
  CalendarClock,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";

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

function formatDuration(minutes: number | undefined): string {
  if (!minutes) return "";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

function isNew(createdAt: number): boolean {
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  return createdAt > sevenDaysAgo;
}

function formatDate(timestamp: number): string {
  const d = new Date(timestamp);
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

// F-11: Relative date formatting for "Updated X ago"
function formatRelativeDate(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  const weeks = Math.floor(days / 7);
  const months = Math.floor(days / 30);

  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  if (weeks < 5) return `${weeks}w ago`;
  return `${months}mo ago`;
}

export default function LearningPathsPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [selectedDomain, setSelectedDomain] = useState<string>("all");

  const domains = useQuery(api.domains.list);
  const paths = useQuery(
    api.learningPaths.list,
    selectedDomain === "all"
      ? { status: "active" }
      : { domainId: selectedDomain as Id<"domains">, status: "active" }
  );

  // LP-01: Assigned learning paths
  const myAssignments = useQuery(api.assignments.getByUser, {});

  // LP-02: User's progress summary for all paths
  const pathSummary = useQuery(api.learningPathProgress.getUserPathSummary, {});

  // LP-07: Bookmarked learning path IDs
  const bookmarkedPathIds = useQuery(api.bookmarks.getMyBookmarkedLearningPathIds, {});
  const toggleBookmark = useMutation(api.bookmarks.toggleLearningPath);

  // F-10: Active domain counts for filtering empty categories
  const domainCounts = useQuery(api.learningPaths.getActiveDomainCounts, {});

  // Build progress map: pathId -> { completedItems, totalItems, completionPercent }
  const progressMap = new Map<
    string,
    { completedItems: number; totalItems: number; completionPercent: number }
  >();
  if (pathSummary) {
    for (const s of pathSummary) {
      progressMap.set(s.pathId, {
        completedItems: s.completedItems,
        totalItems: s.totalItems,
        completionPercent: s.completionPercent,
      });
    }
  }

  // LP-01: Filter assigned learning path assignments
  const assignedLearningPaths = (myAssignments ?? []).filter(
    (a: any) => a.resourceType === "learningPath" && a.status !== "completed"
  );

  const bookmarkedSet = new Set((bookmarkedPathIds ?? []).map((id: any) => id.toString()));

  const handleToggleBookmark = async (
    e: React.MouseEvent,
    pathId: string
  ) => {
    e.stopPropagation();
    try {
      const result = await toggleBookmark({
        learningPathId: pathId as Id<"learningPaths">,
      });
      toast({
        title: result.bookmarked ? "Bookmarked" : "Bookmark removed",
      });
    } catch (err: unknown) {
      toast({
        title: "Error",
        description: (err as Error).message,
        variant: "destructive",
      });
    }
  };

  // F-10: Filter domains to only show those with active learning paths
  const filteredDomains = (domains ?? []).filter(
    (domain: { _id: string }) => (domainCounts?.[domain._id] ?? 0) > 0
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-heading-xl text-clevr-dark-navy">Learning Paths</h1>
        <p className="text-body text-muted-foreground mt-1">
          Curated learning journeys to help you build expertise step by step
        </p>
      </div>

      {/* LP-01: Assigned to Me Section */}
      {assignedLearningPaths.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-heading-lg text-clevr-dark-navy flex items-center gap-2">
            <CalendarClock className="h-5 w-5 text-clevr-medium-teal" />
            Assigned to Me
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {assignedLearningPaths.map((assignment: any) => {
              const progress = progressMap.get(assignment.resourceId);
              const isOverdue =
                assignment.dueDate && assignment.dueDate < Date.now();

              return (
                <div
                  key={assignment._id}
                  onClick={() =>
                    router.push(`/101s/${assignment.resourceId}`)
                  }
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ")
                      router.push(`/101s/${assignment.resourceId}`);
                  }}
                  className="group bg-gradient-to-br from-clevr-medium-teal/5 to-clevr-teal-blue/5 rounded-lg shadow-card hover:shadow-card-hover transition-all cursor-pointer border-2 border-clevr-medium-teal/20 p-4"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="text-body font-semibold text-clevr-dark-navy line-clamp-2 group-hover:text-clevr-teal-blue transition-colors">
                      {assignment.resourceTitle}
                    </h3>
                    <Badge className="bg-clevr-medium-teal text-white shrink-0 text-tiny">
                      Assigned
                    </Badge>
                  </div>

                  {assignment.notes && (
                    <p className="text-body-sm text-muted-foreground line-clamp-1 mb-2">
                      {assignment.notes}
                    </p>
                  )}

                  {/* Progress bar */}
                  {progress && (
                    <div className="mb-2">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-tiny text-muted-foreground">
                          Progress
                        </span>
                        <span className="text-tiny font-medium text-clevr-dark-navy">
                          {progress.completionPercent}%
                        </span>
                      </div>
                      <div className="w-full bg-clevr-light-gray rounded-full h-1.5">
                        <div
                          className="bg-clevr-medium-teal h-1.5 rounded-full transition-all duration-500"
                          style={{
                            width: `${progress.completionPercent}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-3 text-tiny text-muted-foreground">
                    <span className="flex items-center gap-1">
                      Assigned by {assignment.assignerName}
                    </span>
                    {assignment.dueDate && (
                      <span
                        className={`flex items-center gap-1 ${
                          isOverdue ? "text-red-500 font-medium" : ""
                        }`}
                      >
                        {isOverdue && (
                          <AlertTriangle className="h-3 w-3" />
                        )}
                        <CalendarClock className="h-3 w-3" />
                        Due {formatDate(assignment.dueDate)}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Domain Filter Tabs — F-10: only domains with active learning paths, with counts */}
      {filteredDomains.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <Button
            variant={selectedDomain === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedDomain("all")}
            className={
              selectedDomain === "all"
                ? "bg-clevr-dark-navy hover:bg-clevr-dark-navy/90"
                : ""
            }
          >
            All Domains
          </Button>
          {filteredDomains.map(
            (domain: {
              _id: string;
              name: string;
              slug: string;
              icon?: string;
              color?: string;
            }) => {
              const IconComponent = domain.icon
                ? ICON_MAP[domain.icon]
                : undefined;
              const count = domainCounts?.[domain._id] ?? 0;
              return (
                <Button
                  key={domain._id}
                  variant={
                    selectedDomain === domain._id ? "default" : "outline"
                  }
                  size="sm"
                  onClick={() => setSelectedDomain(domain._id)}
                  className={
                    selectedDomain === domain._id
                      ? "bg-clevr-dark-navy hover:bg-clevr-dark-navy/90"
                      : ""
                  }
                >
                  {IconComponent && (
                    <IconComponent className="h-3.5 w-3.5 mr-1.5" />
                  )}
                  {domain.name} ({count})
                </Button>
              );
            }
          )}
        </div>
      )}

      {/* Learning Path Grid */}
      {paths === undefined ? (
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
      ) : paths.length === 0 ? (
        <div className="text-center py-16">
          <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground text-lg">
            No learning paths available yet
          </p>
          <p className="text-muted-foreground text-body-sm mt-1">
            Check back soon for curated learning journeys
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {paths.map(
            (path: {
              _id: string;
              name: string;
              description?: string;
              domainName: string;
              domainColor?: string;
              domainIcon?: string;
              itemCount: number;
              estimatedDuration?: number;
              completionCount?: number;
              coverImage?: string;
              createdAt: number;
              updatedAt: number;
              version?: number;
            }) => {
              const progress = progressMap.get(path._id);
              const isBookmarked = bookmarkedSet.has(path._id);
              const version = path.version ?? 1;
              const isCompleted = progress?.completionPercent === 100;

              return (
                <div
                  key={path._id}
                  onClick={() => router.push(`/101s/${path._id}`)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ")
                      router.push(`/101s/${path._id}`);
                  }}
                  className="group bg-white rounded-lg shadow-card hover:shadow-card-hover transition-all cursor-pointer border-l-4 overflow-hidden"
                  style={{
                    borderLeftColor: path.domainColor ?? "#B1BEC4",
                  }}
                >
                  {path.coverImage && (
                    <img
                      src={path.coverImage}
                      alt=""
                      className="w-full h-36 object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = "none";
                      }}
                    />
                  )}
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="text-body font-semibold text-clevr-dark-navy line-clamp-2 group-hover:text-clevr-teal-blue transition-colors">
                        {path.name}
                      </h3>
                      <div className="flex items-center gap-1 shrink-0">
                        {/* F-02: Version badge */}
                        {version > 1 && (
                          <Badge variant="secondary" className="text-tiny h-5 px-1.5">
                            v{version}
                          </Badge>
                        )}
                        {/* LP-07: Bookmark button */}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0"
                          onClick={(e) =>
                            handleToggleBookmark(e, path._id)
                          }
                          title={
                            isBookmarked
                              ? "Remove bookmark"
                              : "Bookmark this path"
                          }
                        >
                          {isBookmarked ? (
                            <BookmarkCheck className="h-4 w-4 text-clevr-medium-teal" />
                          ) : (
                            <Bookmark className="h-4 w-4 text-muted-foreground" />
                          )}
                        </Button>
                        {isNew(path.createdAt) && (
                          <Badge className="bg-clevr-medium-teal text-white shrink-0 text-tiny">
                            <Sparkles className="h-3 w-3 mr-1" />
                            NEW
                          </Badge>
                        )}
                      </div>
                    </div>

                    {path.description && (
                      <p className="text-body-sm text-muted-foreground line-clamp-2 mb-3">
                        {path.description}
                      </p>
                    )}

                    {/* LP-02: Progress bar on overview */}
                    {progress && progress.completionPercent > 0 && (
                      <div className="mb-3">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-tiny text-muted-foreground">
                            {progress.completedItems}/{progress.totalItems}{" "}
                            completed
                          </span>
                          <span className="text-tiny font-medium text-clevr-dark-navy">
                            {progress.completionPercent}%
                          </span>
                        </div>
                        <div className="w-full bg-clevr-light-gray rounded-full h-1.5">
                          <div
                            className={`h-1.5 rounded-full transition-all duration-500 ${
                              progress.completionPercent === 100
                                ? "bg-green-500"
                                : "bg-clevr-medium-teal"
                            }`}
                            style={{
                              width: `${progress.completionPercent}%`,
                            }}
                          />
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      <Badge
                        variant="outline"
                        className="text-tiny"
                        style={{
                          borderColor: path.domainColor ?? "#B1BEC4",
                          color: path.domainColor ?? "#B1BEC4",
                        }}
                      >
                        {path.domainName}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-4 text-tiny text-muted-foreground">
                      {/* F-13: "sources" instead of "articles" */}
                      <span className="flex items-center gap-1">
                        <BookOpen className="h-3 w-3" />
                        {path.itemCount}{" "}
                        {path.itemCount === 1 ? "source" : "sources"}
                      </span>
                      {path.estimatedDuration && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDuration(path.estimatedDuration)}
                        </span>
                      )}
                      {(path.completionCount ?? 0) > 0 && (
                        <span className="flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          {path.completionCount} completed
                        </span>
                      )}
                    </div>

                    {/* F-11: Last updated date */}
                    <div className="flex items-center gap-2 mt-2 text-tiny text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <RefreshCw className="h-3 w-3" />
                        Updated {formatRelativeDate(path.updatedAt)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            }
          )}
        </div>
      )}
    </div>
  );
}
