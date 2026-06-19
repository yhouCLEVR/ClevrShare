import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import {
  Clock,
  BookOpen,
  Users,
  ArrowLeft,
  CheckCircle2,
  Circle,
  PlayCircle,
  Undo2,
  Bookmark,
  BookmarkCheck,
  Bell,
  RefreshCw,
  Zap,
  RotateCcw,
} from "lucide-react";
import { ItemCompletionDialog } from "@/components/engagement/item-completion-dialog";
import { ArticleDetail } from "@/components/articles/article-detail";

function formatDuration(minutes: number | undefined): string {
  if (!minutes) return "";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

export const Route = createFileRoute("/_app/101s/$id")({ component: LearningPathPage });

function LearningPathPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const pathId = id as Id<"learningPaths">;

  const path = useQuery(api.learningPaths.getById, { id: pathId });
  const progress = useQuery(api.learningPathProgress.getProgress, {
    pathId,
  });

  // Per-source click state — the Done button only appears after the user has
  // actually opened the source (a recorded click on that article).
  const itemArticleIds = useMemo<Id<"articles">[]>(
    () =>
      ((path?.items ?? []) as { articleId: string }[]).map(
        (it) => it.articleId as Id<"articles">
      ),
    [path]
  );
  const itemInteractions = useQuery(
    api.interactions.getMyInteractions,
    itemArticleIds.length > 0 ? { articleIds: itemArticleIds } : "skip"
  );
  const clickedArticleIds = useMemo(() => {
    const s = new Set<string>();
    if (itemInteractions) {
      for (const [id, interaction] of Object.entries(itemInteractions)) {
        if ((interaction as { clicked?: boolean } | null)?.clicked) s.add(id);
      }
    }
    return s;
  }, [itemInteractions]);

  // LP-06: Social proof
  const socialProof = useQuery(
    api.learningPathProgress.getSocialProofForPath,
    { pathId }
  );

  // LP-07: Bookmark status — reactive Convex subscription
  const serverIsBookmarked = useQuery(api.bookmarks.isLearningPathBookmarked, {
    learningPathId: pathId,
  });
  // B-03: Optimistic state for instant visual feedback
  const [optimisticBookmark, setOptimisticBookmark] = useState<boolean | null>(null);
  const prevServerBookmarkRef = useRef(serverIsBookmarked);
  useEffect(() => {
    if (
      optimisticBookmark !== null &&
      serverIsBookmarked !== undefined &&
      prevServerBookmarkRef.current !== serverIsBookmarked
    ) {
      setOptimisticBookmark(null);
    }
    prevServerBookmarkRef.current = serverIsBookmarked;
  }, [serverIsBookmarked, optimisticBookmark]);
  const isBookmarked = optimisticBookmark ?? serverIsBookmarked;

  // F-02: User completion info for versioning
  const completionInfo = useQuery(
    api.learningPathProgress.getUserCompletionInfo,
    { pathId }
  );

  const markStarted = useMutation(api.learningPathProgress.markItemStarted);
  const rateAndComplete = useMutation(
    api.interactions.rateAndCompleteLearningPathItem
  );
  // LP-03: Unmark/unread mutation
  const markIncomplete = useMutation(
    api.learningPathProgress.markItemIncomplete
  );
  // LP-07: Bookmark toggle
  const toggleBookmark = useMutation(api.bookmarks.toggleLearningPath);

  // F-03: Auto-complete sync mutation
  const syncProgress = useMutation(
    api.learningPathProgress.syncProgressFromReadingHistory
  );

  // F-02: Restart mutation
  const restartPath = useMutation(api.learningPathProgress.restartPath);

  // Subscribe bell
  const isPathSubscribed = useQuery(api.subscriptions.isSubscribed, {
    targetType: "learningPath" as const,
    targetId: pathId,
  });
  const subscribeMut = useMutation(api.subscriptions.subscribe);
  const unsubscribeMut = useMutation(api.subscriptions.unsubscribe);

  // F-03: Track if we've synced progress from reading history
  const hasSyncedRef = useRef(false);
  const [syncedCount, setSyncedCount] = useState(0);

  // F-03: Auto-sync progress from prior reading on first load
  useEffect(() => {
    if (
      path &&
      progress !== undefined &&
      !hasSyncedRef.current
    ) {
      hasSyncedRef.current = true;
      syncProgress({ pathId })
        .then((result) => {
          if (result.synced > 0) {
            setSyncedCount(result.synced);
          }
        })
        .catch(() => {
          // Silently fail — non-critical
        });
    }
  }, [path, progress, pathId, syncProgress]);

  const handleToggleSubscribe = async () => {
    try {
      if (isPathSubscribed) {
        await unsubscribeMut({
          targetType: "learningPath",
          targetId: pathId,
        });
        toast({ title: "Unsubscribed" });
      } else {
        await subscribeMut({
          targetType: "learningPath",
          targetId: pathId,
          channels: ["inApp"],
        });
        toast({ title: "Subscribed to updates" });
      }
    } catch (e) {
      toast({
        title: "Error",
        description: String(e),
        variant: "destructive",
      });
    }
  };

  // State for completion dialog
  const [completingItem, setCompletingItem] = useState<{
    itemId: string;
    articleId: string;
    articleTitle: string;
  } | null>(null);

  // State for the source detail popup (same ArticleDetail used on Explore)
  const [selectedArticleId, setSelectedArticleId] = useState<Id<"articles"> | null>(null);

  if (path === undefined || progress === undefined) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="animate-pulse">
          <div className="h-8 bg-clevr-light-gray rounded w-1/3 mb-3" />
          <div className="h-4 bg-clevr-light-gray rounded w-2/3 mb-6" />
          <div className="flex gap-4 mb-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-16 bg-clevr-light-gray rounded-lg w-32"
              />
            ))}
          </div>
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-20 bg-clevr-light-gray rounded-lg mb-3"
            />
          ))}
        </div>
      </div>
    );
  }

  if (!path) {
    return (
      <div className="text-center py-16">
        <p className="text-muted-foreground text-lg">
          Learning path not found
        </p>
        <Button
          variant="ghost"
          onClick={() => { window.location.href = "/101s"; }}
          className="mt-4"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Learning Paths
        </Button>
      </div>
    );
  }

  // Build progress map: itemId -> { status, autoCompleted }
  const progressMap = new Map<string, { status: string; autoCompleted?: boolean }>();
  for (const p of progress ?? []) {
    progressMap.set(p.itemId.toString(), {
      status: p.status,
      autoCompleted: (p as any).autoCompleted,
    });
  }

  const totalItems = path.items.length;
  const completedItems = (progress ?? []).filter(
    (p) => p.status === "completed"
  ).length;
  const progressPercent =
    totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

  const version = (path as any).version ?? 1;

  const handleMarkStarted = async (itemId: string) => {
    try {
      await markStarted({ itemId: itemId as Id<"learningPathItems"> });
    } catch (e) {
      toast({
        title: "Error",
        description: String(e),
        variant: "destructive",
      });
    }
  };

  // Open the source in the ArticleDetail popup (same as Explore) and mark it started.
  const handleOpenSource = (
    item: { _id: string; articleId: string },
    status: string
  ) => {
    setSelectedArticleId(item.articleId as Id<"articles">);
    if (status === "not_started") {
      handleMarkStarted(item._id);
    }
  };

  const handleOpenCompletionDialog = (
    itemId: string,
    articleId: string,
    articleTitle: string
  ) => {
    setCompletingItem({ itemId, articleId, articleTitle });
  };

  const handleRateAndComplete = async (data: {
    rating: number;
    liked: boolean;
    textFeedback?: string;
    reactions?: string[];
  }) => {
    if (!completingItem) return;
    try {
      await rateAndComplete({
        articleId: completingItem.articleId as Id<"articles">,
        itemId: completingItem.itemId as Id<"learningPathItems">,
        rating: data.rating,
        liked: data.liked,
        textFeedback: data.textFeedback,
      });
      toast({ title: "Source completed!" });
      setCompletingItem(null);
    } catch (e) {
      toast({
        title: "Error",
        description: String(e),
        variant: "destructive",
      });
    }
  };

  // LP-03: Unmark handler
  const handleMarkIncomplete = async (itemId: string) => {
    try {
      await markIncomplete({ itemId: itemId as Id<"learningPathItems"> });
      toast({ title: "Source marked as incomplete" });
    } catch (e) {
      toast({
        title: "Error",
        description: String(e),
        variant: "destructive",
      });
    }
  };

  // LP-07: Bookmark handler with optimistic UI
  const handleToggleBookmark = async () => {
    const nextVal = !isBookmarked;
    setOptimisticBookmark(nextVal);
    try {
      await toggleBookmark({ learningPathId: pathId });
      toast({
        title: nextVal ? "Bookmarked" : "Bookmark removed",
      });
    } catch (e) {
      setOptimisticBookmark(null);
      toast({
        title: "Error",
        description: String(e),
        variant: "destructive",
      });
    }
  };

  // F-02: Restart handler
  const handleRestart = async () => {
    try {
      await restartPath({ pathId });
      toast({ title: "Progress reset. Starting fresh!" });
    } catch (e) {
      toast({
        title: "Error",
        description: String(e),
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Back button */}
      <Button
        variant="ghost"
        size="sm"
        onClick={() => { window.location.href = "/101s"; }}
        className="text-muted-foreground -ml-2"
      >
        <ArrowLeft className="h-4 w-4 mr-1" />
        Back to Learning Paths
      </Button>

      {/* Header */}
      <div>
        <div className="flex items-start gap-3 mb-2">
          <h1 className="text-heading-xl text-clevr-dark-navy">{path.name}</h1>
          <Badge
            variant="outline"
            className="shrink-0 mt-1"
            style={{
              borderColor: path.domainColor ?? "#B1BEC4",
              color: path.domainColor ?? "#B1BEC4",
            }}
          >
            {path.domainName}
          </Badge>
          {/* F-02: Version badge */}
          {version > 1 && (
            <Badge variant="secondary" className="shrink-0 mt-1 text-tiny">
              v{version}
            </Badge>
          )}
          {/* LP-07: Bookmark button on detail page */}
          <Button
            variant="outline"
            size="sm"
            className="shrink-0 mt-0.5"
            onClick={handleToggleBookmark}
          >
            {isBookmarked ? (
              <>
                <BookmarkCheck className="h-4 w-4 mr-1 text-clevr-medium-teal" />
                Bookmarked
              </>
            ) : (
              <>
                <Bookmark className="h-4 w-4 mr-1" />
                Bookmark
              </>
            )}
          </Button>
          {/* Subscribe bell */}
          <button
            onClick={handleToggleSubscribe}
            className={`shrink-0 mt-1.5 p-1.5 rounded-full transition-all ${
              isPathSubscribed
                ? "bg-clevr-medium-teal/15 text-clevr-medium-teal hover:bg-red-50 hover:text-red-400"
                : "text-muted-foreground/40 hover:text-clevr-medium-teal hover:bg-clevr-medium-teal/10"
            }`}
            title={
              isPathSubscribed
                ? "Unsubscribe from updates"
                : "Subscribe to get notified about new content"
            }
          >
            {isPathSubscribed ? (
              <Bell className="h-5 w-5 fill-current" />
            ) : (
              <Bell className="h-5 w-5" />
            )}
          </button>
        </div>
        {path.description && (
          <p className="text-body text-muted-foreground max-w-2xl">
            {path.description}
          </p>
        )}
        <p className="text-body-sm text-muted-foreground mt-2">
          Created by {path.creatorName}
        </p>
      </div>

      {/* F-02: Updated since completion banner */}
      {completionInfo?.updatedSinceCompletion && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <RefreshCw className="h-5 w-5 text-amber-600" />
            <div>
              <p className="text-body-sm font-medium text-amber-800">
                Updated since you completed it
              </p>
              <p className="text-tiny text-amber-600">
                This path has been updated from v{completionInfo.completedOnVersion} to v{completionInfo.currentVersion}. New content may have been added.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRestart}
            className="border-amber-300 text-amber-700 hover:bg-amber-100 shrink-0"
          >
            <RotateCcw className="h-4 w-4 mr-1" />
            Restart
          </Button>
        </div>
      )}

      {/* F-03: Auto-completed notice */}
      {syncedCount > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-3 flex items-center gap-2">
          <Zap className="h-4 w-4 text-blue-500" />
          <p className="text-body-sm text-blue-700">
            {syncedCount} {syncedCount === 1 ? "source was" : "sources were"} auto-synced based on your prior reading history.
          </p>
        </div>
      )}

      {/* Progress Bar */}
      {totalItems > 0 && (
        <div className="bg-white rounded-lg shadow-card p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-body-sm font-medium text-clevr-dark-navy">
              Your Progress
            </span>
            <span className="text-body-sm text-muted-foreground">
              {completedItems} / {totalItems} completed ({progressPercent}%)
            </span>
          </div>
          <div className="w-full bg-clevr-light-gray rounded-full h-2.5">
            <div
              className={`h-2.5 rounded-full transition-all duration-500 ${
                progressPercent === 100 ? "bg-green-500" : "bg-clevr-medium-teal"
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      )}

      {/* Stats Ribbon — F-13: "Sources" instead of "Articles" */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-card p-4 text-center">
          <BookOpen className="h-5 w-5 text-clevr-medium-teal mx-auto mb-1" />
          <p className="text-heading-lg text-clevr-dark-navy">{totalItems}</p>
          <p className="text-tiny text-muted-foreground">Sources</p>
        </div>
        <div className="bg-white rounded-lg shadow-card p-4 text-center">
          <Clock className="h-5 w-5 text-clevr-medium-teal mx-auto mb-1" />
          <p className="text-heading-lg text-clevr-dark-navy">
            {formatDuration(path.estimatedDuration) || "--"}
          </p>
          <p className="text-tiny text-muted-foreground">Est. Duration</p>
        </div>
        <div className="bg-white rounded-lg shadow-card p-4 text-center">
          <Users className="h-5 w-5 text-clevr-medium-teal mx-auto mb-1" />
          <p className="text-heading-lg text-clevr-dark-navy">
            {path.completionCount}
          </p>
          <p className="text-tiny text-muted-foreground">Completions</p>
        </div>
        <div className="bg-white rounded-lg shadow-card p-4 text-center">
          <CheckCircle2 className="h-5 w-5 text-clevr-medium-teal mx-auto mb-1" />
          <p className="text-heading-lg text-clevr-dark-navy">
            {progressPercent}%
          </p>
          <p className="text-tiny text-muted-foreground">Your Progress</p>
        </div>
      </div>

      {/* LP-06: Social proof */}
      {socialProof && socialProof.roleName && socialProof.percentage > 0 && (
        <div className="bg-clevr-light-gray/50 rounded-lg px-4 py-3 text-body-sm text-muted-foreground">
          <Users className="h-4 w-4 inline mr-1.5 text-clevr-medium-teal" />
          {socialProof.percentage}% of {socialProof.roleName}s have completed
          this path
        </div>
      )}

      {/* Items List — F-13: "Sources" instead of "Articles" */}
      <div className="space-y-3">
        <h2 className="text-heading-lg text-clevr-dark-navy">Sources</h2>
        {path.items.length === 0 ? (
          <div className="bg-white rounded-lg shadow-card p-8 text-center">
            <p className="text-muted-foreground">
              No sources have been added to this learning path yet.
            </p>
          </div>
        ) : (
          path.items.map(
            (
              item: {
                _id: string;
                articleId: string;
                order: number;
                notes?: string;
                estimatedTime?: number;
                articleTitle: string;
                articleDescription?: string;
                articleUrl?: string;
                articleDifficulty?: string;
                articleEstimatedReadTime?: number;
                articleStatus?: string;
              },
              index: number
            ) => {
              const itemProgress = progressMap.get(item._id);
              const status = itemProgress?.status ?? "not_started";
              const isAutoCompleted = itemProgress?.autoCompleted === true;
              const readTime =
                item.estimatedTime ?? item.articleEstimatedReadTime;

              return (
                <div
                  key={item._id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleOpenSource(item, status)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleOpenSource(item, status);
                    }
                  }}
                  className={`bg-white rounded-lg shadow-card p-4 flex items-start gap-4 transition-all cursor-pointer hover:shadow-card-hover ${
                    status === "completed" ? "opacity-75" : ""
                  }`}
                >
                  {/* Status Icon */}
                  <div className="shrink-0 pt-0.5">
                    {status === "completed" ? (
                      <CheckCircle2 className="h-6 w-6 text-green-500" />
                    ) : status === "in_progress" ? (
                      <PlayCircle className="h-6 w-6 text-clevr-medium-teal" />
                    ) : (
                      <Circle className="h-6 w-6 text-gray-300" />
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      {/* F-13: "Source X of Y" numbering */}
                      <span className="text-tiny text-muted-foreground font-mono">
                        {index + 1}.
                      </span>
                      <h3
                        className={`text-body font-medium ${
                          status === "completed"
                            ? "text-muted-foreground line-through"
                            : "text-clevr-dark-navy"
                        }`}
                      >
                        {item.articleTitle}
                      </h3>
                      {/* F-03: Auto-completed indicator */}
                      {isAutoCompleted && status === "completed" && (
                        <Badge variant="secondary" className="text-tiny h-5 px-1.5 bg-blue-50 text-blue-600 border-blue-200">
                          <Zap className="h-3 w-3 mr-0.5" />
                          Auto-completed
                        </Badge>
                      )}
                      {isAutoCompleted && status === "in_progress" && (
                        <Badge variant="secondary" className="text-tiny h-5 px-1.5 bg-blue-50 text-blue-600 border-blue-200">
                          <Zap className="h-3 w-3 mr-0.5" />
                          Prior reading
                        </Badge>
                      )}
                    </div>
                    {item.articleDescription && (
                      <p className="text-body-sm text-muted-foreground line-clamp-1 mb-1">
                        {item.articleDescription}
                      </p>
                    )}
                    {item.notes && (
                      <p className="text-body-sm text-clevr-teal-blue italic mb-1">
                        Curator note: {item.notes}
                      </p>
                    )}
                    <div className="flex items-center gap-3 text-tiny text-muted-foreground">
                      {readTime && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {readTime} min
                        </span>
                      )}
                      {item.articleDifficulty && (
                        <Badge
                          variant="secondary"
                          className="text-tiny h-5"
                        >
                          {item.articleDifficulty}
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="shrink-0 flex items-center gap-2">
                    {status === "completed" ? (
                      /* LP-03: Unmark/unread button */
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMarkIncomplete(item._id);
                        }}
                        className="text-muted-foreground border-gray-200 hover:bg-gray-50"
                        title="Mark as incomplete"
                      >
                        <Undo2 className="h-4 w-4 mr-1" />
                        Undo
                      </Button>
                    ) : clickedArticleIds.has(item.articleId) ? (
                      /* Done only appears once the user has actually opened the source */
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenCompletionDialog(
                            item._id,
                            item.articleId,
                            item.articleTitle
                          );
                        }}
                        className="text-green-600 border-green-200 hover:bg-green-50"
                      >
                        <CheckCircle2 className="h-4 w-4 mr-1" />
                        Done
                      </Button>
                    ) : null}
                  </div>
                </div>
              );
            }
          )
        )}
      </div>

      {/* F-12: Completion Rating Dialog with all feedback options */}
      <ItemCompletionDialog
        open={completingItem !== null}
        onClose={() => setCompletingItem(null)}
        onSubmit={handleRateAndComplete}
        articleTitle={completingItem?.articleTitle ?? ""}
        articleId={completingItem?.articleId as Id<"articles"> | undefined}
      />

      {/* Source detail popup — same component used on Explore */}
      <ArticleDetail
        articleId={selectedArticleId}
        onClose={() => setSelectedArticleId(null)}
      />
    </div>
  );
}
