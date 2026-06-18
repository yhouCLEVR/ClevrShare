import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import { ArticleDetail } from "@/components/articles/article-detail";
import { ArticleCard, ArticleWithDomain } from "@/components/articles/article-card";
import { TrafficLightRing } from "@/components/engagement/traffic-light-ring";
import {
  Bookmark,
  BookmarkX,
  Clock,
  Eye,
  EyeOff,
  BookOpen,
  Users,
} from "lucide-react";

type ReadFilter = "all" | "unread" | "read";

export const Route = createFileRoute("/_app/bookmarks")({ component: BookmarksPage });

function BookmarksPage() {
  const bookmarks = useQuery(api.bookmarks.listWithEngagement, {});
  const toggleBookmark = useMutation(api.bookmarks.toggle);
  // B-15: Toggle mark-as-read from bookmarks view
  const toggleMarkAsRead = useMutation(api.interactions.toggleMarkAsRead);
  // LP-07: Learning path bookmarks
  const lpBookmarks = useQuery(api.bookmarks.listLearningPathBookmarks, {});
  const toggleLpBookmark = useMutation(api.bookmarks.toggleLearningPath);
  const { toast } = useToast();
  const [selectedArticleId, setSelectedArticleId] = useState<Id<"articles"> | null>(null);
  const [readFilter, setReadFilter] = useState<ReadFilter>("all");
  const [hideRead, setHideRead] = useState(false);

  // Compute counts
  const counts = useMemo(() => {
    if (!bookmarks) return { all: 0, unread: 0, read: 0 };
    const unread = bookmarks.filter((bm) => !bm.isRead).length;
    const read = bookmarks.filter((bm) => bm.isRead).length;
    return { all: bookmarks.length, unread, read };
  }, [bookmarks]);

  // Apply filters
  const filteredBookmarks = useMemo(() => {
    if (!bookmarks) return [];
    let result = [...bookmarks];

    // Apply hide-read toggle
    if (hideRead) {
      result = result.filter((bm) => !bm.isRead);
    }

    // Apply tab filter
    switch (readFilter) {
      case "unread":
        result = result.filter((bm) => !bm.isRead);
        break;
      case "read":
        result = result.filter((bm) => bm.isRead);
        break;
    }

    return result;
  }, [bookmarks, readFilter, hideRead]);

  if (bookmarks === undefined) {
    return <div className="p-8 text-center text-muted-foreground">Loading...</div>;
  }

  const handleRemove = async (e: React.MouseEvent, articleId: Id<"articles">) => {
    e.stopPropagation();
    try {
      await toggleBookmark({ articleId });
      toast({ title: "Bookmark removed" });
    } catch (err: unknown) {
      toast({ title: "Error", description: (err as Error).message, variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-heading-lg text-clevr-dark-navy flex items-center gap-2">
            <Bookmark className="h-6 w-6 text-clevr-medium-teal" />
            Bookmarks
          </h1>
          <p className="text-body-sm text-muted-foreground mt-1">
            Articles you have saved for later
            {counts.unread > 0 && (
              <span className="ml-2 text-clevr-medium-teal font-medium">
                ({counts.unread} unread)
              </span>
            )}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setHideRead(!hideRead)}
          className="gap-2"
        >
          {hideRead ? (
            <>
              <Eye className="h-4 w-4" />
              Show Read
            </>
          ) : (
            <>
              <EyeOff className="h-4 w-4" />
              Hide Read
            </>
          )}
        </Button>
      </div>

      {/* Filter tabs */}
      <Tabs value={readFilter} onValueChange={(v) => setReadFilter(v as ReadFilter)}>
        <TabsList>
          <TabsTrigger value="all">
            All
            <span className="ml-1.5 rounded-full bg-clevr-dark-navy/10 px-1.5 py-0.5 text-xs">
              {counts.all}
            </span>
          </TabsTrigger>
          <TabsTrigger value="unread">
            Unread
            {counts.unread > 0 && (
              <span className="ml-1.5 rounded-full bg-clevr-medium-teal/20 text-clevr-deep-teal px-1.5 py-0.5 text-xs">
                {counts.unread}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="read">
            Read
            <span className="ml-1.5 rounded-full bg-clevr-dark-navy/10 px-1.5 py-0.5 text-xs">
              {counts.read}
            </span>
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {bookmarks.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Bookmark className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">No bookmarks yet</h3>
            <p className="text-muted-foreground mt-1">
              Bookmark articles from the Explore page to save them here.
            </p>
          </CardContent>
        </Card>
      ) : filteredBookmarks.length === 0 ? (
        <div className="py-8 text-center text-muted-foreground">
          <p>No bookmarks match the current filter.</p>
          {(hideRead || readFilter !== "all") && (
            <p className="mt-2 text-body-sm">
              {hideRead && counts.read > 0 && (
                <span>{counts.read} read {counts.read === 1 ? "article is" : "articles are"} hidden. </span>
              )}
              <button
                onClick={() => { setHideRead(false); setReadFilter("all"); }}
                className="text-clevr-medium-teal hover:text-clevr-deep-teal font-medium underline underline-offset-2"
              >
                Show all bookmarks
              </button>
            </p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredBookmarks.map((bm) => {
            const article = bm.article;

            return (
              <div key={bm._id} className="relative group">
                {/* Read/unread visual indicator */}
                {!bm.isRead && (
                  <div className="absolute top-2 left-2 z-10">
                    <span className="inline-flex items-center rounded-full bg-clevr-medium-teal px-2 py-0.5 text-[10px] font-bold uppercase text-white shadow-sm">
                      UNREAD
                    </span>
                  </div>
                )}
                {/* B-15: Mark as read/unread toggle button */}
                <div className="absolute bottom-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                  <button
                    onClick={async (e) => {
                      e.stopPropagation();
                      try {
                        await toggleMarkAsRead({ articleId: article._id });
                        toast({ title: bm.isRead ? "Marked as unread" : "Marked as read" });
                      } catch (err: unknown) {
                        toast({ title: "Error", description: (err as Error).message, variant: "destructive" });
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-md bg-white/90 shadow-sm border border-gray-200 px-2 py-1 text-[11px] font-medium text-clevr-dark-navy hover:bg-gray-50 transition-colors"
                    title={bm.isRead ? "Mark as unread" : "Mark as read"}
                  >
                    {bm.isRead ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                    {bm.isRead ? "Unread" : "Read"}
                  </button>
                </div>
                <ArticleCard
                  article={article as ArticleWithDomain}
                  engagementLevel={bm.engagementLevel as "none" | "clicked" | "partial" | "full"}
                  shared={bm.shared}
                  isBookmarked={true}
                  isRead={bm.isRead}
                  onClick={() => setSelectedArticleId(article._id)}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* LP-07: Bookmarked Learning Paths Section */}
      {lpBookmarks && lpBookmarks.length > 0 && (
        <div className="space-y-3 pt-4 border-t">
          <h2 className="text-heading-lg text-clevr-dark-navy flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-clevr-medium-teal" />
            Bookmarked Learning Paths
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {lpBookmarks.map((bm: any) => {
              const lp = bm.learningPath;
              return (
                <Card
                  key={bm._id}
                  className="flex flex-col cursor-pointer hover:shadow-md transition-shadow border-l-4"
                  style={{ borderLeftColor: lp.domainColor ?? "#B1BEC4" }}
                  onClick={() => { window.location.href = `/101s/${lp._id}`; }}
                >
                  <CardContent className="pt-4 pb-3 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h3 className="text-base font-semibold leading-snug line-clamp-2 text-clevr-dark-navy">
                          {lp.name}
                        </h3>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="shrink-0 -mt-1 -mr-2"
                          onClick={async (e) => {
                            e.stopPropagation();
                            try {
                              await toggleLpBookmark({
                                learningPathId: lp._id,
                              });
                              toast({ title: "Bookmark removed" });
                            } catch (err: unknown) {
                              toast({
                                title: "Error",
                                description: (err as Error).message,
                                variant: "destructive",
                              });
                            }
                          }}
                          title="Remove bookmark"
                        >
                          <BookmarkX className="h-4 w-4 text-muted-foreground" />
                        </Button>
                      </div>
                      {lp.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                          {lp.description}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <Badge
                        variant="outline"
                        className="text-[10px]"
                        style={{
                          borderColor: lp.domainColor ?? "#B1BEC4",
                          color: lp.domainColor ?? "#B1BEC4",
                        }}
                      >
                        {lp.domainName}
                      </Badge>
                      <span className="flex items-center gap-1">
                        <BookOpen className="h-3 w-3" />
                        {lp.itemCount} articles
                      </span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      <ArticleDetail
        articleId={selectedArticleId}
        onClose={() => setSelectedArticleId(null)}
      />
    </div>
  );
}
