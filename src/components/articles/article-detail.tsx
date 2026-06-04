"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/components/ui/use-toast";
import { DifficultyBadge } from "./difficulty-badge";
import { TemplateBadge } from "./template-badge";
import { TrafficLightRing } from "@/components/engagement/traffic-light-ring";
import { StarRating } from "@/components/engagement/star-rating";
import { ReactionChips } from "@/components/engagement/reaction-chips";
import { EngagementActivity } from "@/components/engagement/engagement-activity";
import { AddToCollectionButton } from "@/components/collections/add-to-collection-button";
import { Clock, ExternalLink, Calendar, User, Heart, Share2, Flag, MessageSquare, Send, BookCheck, MoreHorizontal, Bookmark, Play, Headphones, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { proxyImageUrl } from "@/lib/image-proxy";
import { getContentTypeLabels } from "@/lib/content-type-labels";

interface ArticleDetailProps {
  articleId: Id<"articles"> | null;
  onClose: () => void;
}

function formatDate(timestamp: number): string {
  const d = new Date(timestamp);
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function ArticleHeroImage({ src }: { src?: string }) {
  const [error, setError] = useState(false);
  if (!src || error) return null;
  return (
    <img
      src={proxyImageUrl(src)}
      alt=""
      className="h-56 w-full rounded-lg object-cover"
      style={{ maxWidth: "100%" }}
      onError={() => setError(true)}
    />
  );
}

export function ArticleDetail({ articleId, onClose }: ArticleDetailProps) {
  const { toast } = useToast();
  const article = useQuery(
    api.articles.getById,
    articleId ? { id: articleId } : "skip"
  );
  const tags = useQuery(
    api.tags.getByArticle,
    articleId ? { articleId } : "skip"
  );
  const domains = useQuery(api.domains.list);

  // Report a Problem state
  const reportProblem = useMutation(api.resourceTasks.report);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportType, setReportType] = useState<string>("stale_content");
  const [reportDescription, setReportDescription] = useState("");
  const [reportSeverity, setReportSeverity] = useState<string>("");
  const [reportSubmitting, setReportSubmitting] = useState(false);

  const handleReportSubmit = async () => {
    if (!articleId || !reportDescription.trim()) return;
    setReportSubmitting(true);
    try {
      await reportProblem({
        resourceId: articleId,
        type: reportType as "problem" | "suggestion" | "stale_content" | "broken_link",
        description: reportDescription.trim(),
        severity: reportSeverity
          ? (reportSeverity as "low" | "medium" | "high")
          : undefined,
      });
      toast({ title: "Report submitted. Thank you!" });
      setReportOpen(false);
      setReportDescription("");
      setReportType("stale_content");
      setReportSeverity("");
    } catch (e) {
      toast({ title: "Error", description: String(e), variant: "destructive" });
    } finally {
      setReportSubmitting(false);
    }
  };

  // Bookmark data
  const isBookmarked = useQuery(
    api.bookmarks.isBookmarked,
    articleId ? { articleId } : "skip",
  );
  const toggleBookmark = useMutation(api.bookmarks.toggle);

  // Engagement data
  const interaction = useQuery(
    (api as any).interactions.getForArticle,
    articleId ? { articleId } : "skip",
  );

  const reactionCounts = useQuery(
    (api as any).interactions.getReactionCounts,
    articleId ? { articleId } : "skip",
  );

  const recordClick = useMutation((api as any).interactions.recordClick);
  const toggleLike = useMutation((api as any).interactions.toggleLike);
  const recordShare = useMutation((api as any).interactions.recordShare);
  const setTextFeedback = useMutation((api as any).interactions.setTextFeedback);
  const toggleMarkAsRead = useMutation((api as any).interactions.toggleMarkAsRead);

  // Text feedback state
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
  const [feedbackSaved, setFeedbackSaved] = useState(false);

  const domain = domains?.find((d: { _id: Id<"domains">; color?: string; name: string }) => d._id === article?.domainId);

  const handleReadArticle = (e: React.MouseEvent) => {
    e.preventDefault();
    if (article?.url) {
      window.open(article.url, "_blank", "noopener,noreferrer");
    }
    if (articleId) {
      recordClick({ articleId }).catch((err: unknown) =>
        console.error("Failed to record click:", err)
      );
    }
  };

  const handleToggleLike = async () => {
    if (articleId) {
      try {
        await toggleLike({ articleId });
      } catch (e) {
        console.error("Failed to toggle like:", e);
      }
    }
  };

  const handleToggleMarkAsRead = async () => {
    if (articleId) {
      try {
        const wasRead = interaction?.markedAsRead;
        await toggleMarkAsRead({ articleId });
        toast({ title: wasRead ? "Marked as unread" : "Marked as read" });
      } catch (e) {
        console.error("Failed to toggle mark as read:", e);
      }
    }
  };

  const handleShare = async () => {
    if (articleId) {
      try {
        const url = `${window.location.origin}/articles/${articleId}`;
        await navigator.clipboard.writeText(url);
        toast({ title: "Link copied to clipboard!" });
        await recordShare({ articleId });
      } catch (e) {
        console.error("Failed to share:", e);
        toast({ title: "Failed to copy link", variant: "destructive" });
      }
    }
  };

  return (
    <Dialog open={articleId !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto overflow-x-hidden [&>*]:min-w-0">
        {!article ? (
          <div className="py-12 text-center text-muted-foreground">
            <DialogTitle className="sr-only">Loading article</DialogTitle>
            Loading...
          </div>
        ) : (
          <>
            <DialogHeader>
              {/* 1. Badges */}
              <div className="flex items-center gap-2 flex-wrap mb-2">
                {domain && (
                  <span
                    className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium text-white"
                    style={{ backgroundColor: domain.color ?? "#94B8BF" }}
                  >
                    {domain.name}
                  </span>
                )}
                <DifficultyBadge difficulty={article.difficulty} />
                <TemplateBadge templateType={article.templateType} />
                {interaction && (
                  <TrafficLightRing
                    level={interaction.engagementLevel ?? "none"}
                    shared={interaction.shared ?? false}
                    size="md"
                  />
                )}
              </div>

              {/* 2. Title */}
              <DialogTitle className="text-heading-lg text-clevr-dark-navy">
                {article.title}
              </DialogTitle>
              <DialogDescription className="sr-only">
                Article details for {article.title}
              </DialogDescription>

              {/* 3. Meta (moved up, right under title) */}
              <div className="flex items-center gap-4 text-body-sm text-muted-foreground pt-1 flex-wrap">
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-clevr-medium-teal" />
                  {formatDate(article.createdAt)}
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-clevr-medium-teal" />
                  {article.estimatedReadTime} min {getContentTypeLabels(article.templateType).timeSuffix}
                </span>
                {/* F-17: Show who added the article */}
                {(article as any).creatorName && (article as any).creatorName !== "Unknown" && (
                  <span className="flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-clevr-medium-teal" />
                    Added by {(article as any).creatorName}
                  </span>
                )}
                {article.isInternal && (
                  <span className="flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-clevr-medium-teal" />
                    Internal
                  </span>
                )}
              </div>
            </DialogHeader>

            {/* 4. Hero image */}
            <ArticleHeroImage src={article.coverImage} />

            <div className="space-y-5">
              {/* 5. Curator note (if present, as a styled excerpt) */}
              {article.curatorNote && (
                <div className="rounded-lg bg-clevr-light-gray border-l-4 border-clevr-warm-tan p-4">
                  <p className="text-body-sm text-clevr-dark-navy italic">
                    &ldquo;{article.curatorNote}&rdquo;
                  </p>
                </div>
              )}

              {/* 6. Description (no label, just the text) */}
              {article.description && (
                <p className="text-body text-muted-foreground leading-relaxed whitespace-pre-wrap">
                  {article.description}
                </p>
              )}

              {/* Tags */}
              {tags && tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag: { _id: Id<"tags">; name: string }) => (
                    <span
                      key={tag._id}
                      className="inline-flex items-center rounded-full bg-clevr-light-gray px-3 py-1 text-body-sm text-clevr-dark-navy"
                    >
                      {tag.name}
                    </span>
                  ))}
                </div>
              )}

              {/* 7. Action row: Read/Watch + Like + Mark as Read + Share + overflow menu */}
              {(() => {
                const labels = getContentTypeLabels(article.templateType);
                const CtaIcon = labels.iconHint === "play" ? Play : labels.iconHint === "headphones" ? Headphones : ExternalLink;
                return (
              <div className="flex items-center gap-2 pt-2">
                <a
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleReadArticle}
                  className="inline-flex items-center justify-center gap-1.5 rounded-md h-9 px-4 text-sm font-medium bg-clevr-dark-navy hover:bg-clevr-deep-teal text-white transition-colors"
                >
                  <CtaIcon className="h-3.5 w-3.5" />
                  {labels.ctaLabel}
                </a>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleToggleLike}
                  className={
                    interaction?.liked
                      ? "text-clevr-coral-pink border-clevr-coral-pink hover:bg-clevr-coral-pink/10"
                      : ""
                  }
                >
                  <Heart
                    className={`h-3.5 w-3.5 ${interaction?.liked ? "fill-clevr-coral-pink" : ""}`}
                  />
                  {(article.likeCount ?? 0) > 0 && (
                    <span className="ml-1">{article.likeCount}</span>
                  )}
                </Button>
                {/* F-07: Mark as read — prominently in main action bar */}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleToggleMarkAsRead}
                  className={
                    interaction?.markedAsRead
                      ? "text-green-600 border-green-600 hover:bg-green-50"
                      : ""
                  }
                >
                  {interaction?.markedAsRead ? (
                    <CheckCircle2 className="h-3.5 w-3.5 fill-green-600 text-white" />
                  ) : (
                    <BookCheck className="h-3.5 w-3.5" />
                  )}
                  <span className="ml-1">
                    {interaction?.markedAsRead ? "Marked as read" : "Mark as read"}
                  </span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleShare}
                >
                  <Share2 className="h-3.5 w-3.5" />
                  {(article.shareCount ?? 0) > 0 && (
                    <span className="ml-1">{article.shareCount}</span>
                  )}
                </Button>

                {/* Overflow menu for secondary actions */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="ml-auto">
                      <MoreHorizontal className="h-3.5 w-3.5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={async () => {
                      if (articleId) {
                        try {
                          await toggleBookmark({ articleId });
                          toast({ title: isBookmarked ? "Bookmark removed" : "Bookmarked!" });
                        } catch (e) {
                          console.error("Failed to toggle bookmark:", e);
                        }
                      }
                    }}>
                      <Bookmark className={`h-4 w-4 mr-2 ${isBookmarked ? "fill-clevr-medium-teal text-clevr-medium-teal" : ""}`} />
                      {isBookmarked ? "Remove bookmark" : "Bookmark"}
                    </DropdownMenuItem>
                    <AddToCollectionButton articleId={article._id} variant="dropdown-item" />
                    <DropdownMenuItem onClick={() => setReportOpen(true)}>
                      <Flag className="h-4 w-4 mr-2 text-orange-500" />
                      Report a problem
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
                );
              })()}

              {/* Community rating (always visible as social proof) */}
              {(article.avgRating ?? 0) > 0 && (
                <div className="flex items-center gap-2 text-body-sm text-muted-foreground">
                  <span className="text-amber-500">{"★".repeat(Math.round(article.avgRating ?? 0))}</span>
                  <span>{(article.avgRating ?? 0).toFixed(1)}</span>
                  <span>({article.ratingCount ?? 0} {(article.ratingCount ?? 0) === 1 ? "rating" : "ratings"})</span>
                </div>
              )}

              {/* Your rating, reactions & feedback - only after reading */}
              {interaction?.clicked && (
                <>
                  <div className="border-t pt-4">
                    <h4 className="text-heading-sm text-clevr-dark-navy mb-2">Rate this article</h4>
                    <StarRating
                      articleId={article._id}
                      currentRating={interaction?.rating ?? 0}
                      averageRating={article.avgRating ?? 0}
                      ratingCount={article.ratingCount ?? 0}
                    />
                  </div>

                  {/* Top Reactions (your reactions after reading) */}
                  <div>
                    <h4 className="text-heading-sm text-clevr-dark-navy mb-2">Top Reactions</h4>
                    <ReactionChips
                      articleId={article._id}
                      userReactions={interaction?.reactions ?? []}
                      reactionCounts={reactionCounts ?? {}}
                    />
                  </div>

                  {/* Text Feedback (visible after rating) */}
                  {interaction.rating && interaction.rating > 0 && (
                    <div>
                      <h4 className="text-heading-sm text-clevr-dark-navy mb-2 flex items-center gap-2">
                        <MessageSquare className="h-4 w-4 text-clevr-medium-teal" />
                        Leave feedback for curators
                      </h4>
                      {interaction.textFeedback ? (
                        <div className="rounded-lg bg-clevr-light-gray p-3">
                          <p className="text-body-sm text-clevr-dark-navy italic">
                            &ldquo;{interaction.textFeedback}&rdquo;
                          </p>
                          <p className="text-tiny text-muted-foreground mt-1">
                            Your feedback has been submitted.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <Textarea
                            placeholder="Share your thoughts about this article with the curators..."
                            value={feedbackText}
                            onChange={(e) => setFeedbackText(e.target.value)}
                            rows={3}
                          />
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              disabled={!feedbackText.trim() || feedbackSubmitting}
                              onClick={async () => {
                                if (!articleId || !feedbackText.trim()) return;
                                setFeedbackSubmitting(true);
                                try {
                                  await setTextFeedback({
                                    articleId,
                                    textFeedback: feedbackText.trim(),
                                  });
                                  setFeedbackSaved(true);
                                  setFeedbackText("");
                                  setTimeout(() => setFeedbackSaved(false), 3000);
                                } catch (e) {
                                  console.error("Failed to submit feedback:", e);
                                } finally {
                                  setFeedbackSubmitting(false);
                                }
                              }}
                              className="bg-clevr-deep-teal hover:bg-clevr-dark-navy"
                            >
                              <Send className="h-3 w-3 mr-1" />
                              {feedbackSubmitting ? "Submitting..." : "Submit Feedback"}
                            </Button>
                            {feedbackSaved && (
                              <span className="text-tiny text-green-600">
                                Feedback submitted!
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* Community Activity (social proof - who engaged) */}
              <div>
                <h4 className="text-heading-sm text-clevr-dark-navy mb-2">Community Activity</h4>
                <EngagementActivity articleId={article._id} />
              </div>
            </div>
          </>
        )}
      </DialogContent>

      {/* Report a Problem Dialog */}
      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Flag Content</DialogTitle>
            <DialogDescription>
              Report an issue with this article so a curator can review it.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Reason</label>
              <Select value={reportType} onValueChange={setReportType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="stale_content">Outdated Content</SelectItem>
                  <SelectItem value="problem">Incorrect Information</SelectItem>
                  <SelectItem value="broken_link">Broken Link</SelectItem>
                  <SelectItem value="suggestion">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium">Description *</label>
              <Textarea
                value={reportDescription}
                onChange={(e) => setReportDescription(e.target.value)}
                placeholder="Describe the issue..."
                rows={4}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Severity (optional)</label>
              <Select value={reportSeverity} onValueChange={setReportSeverity}>
                <SelectTrigger>
                  <SelectValue placeholder="Select severity" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
              {/* B-07: Informational note about high-priority reports */}
              <p className="text-xs text-muted-foreground mt-1.5">
                High-priority reports flag the article for curator review but do not hide it.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReportOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleReportSubmit}
              disabled={!reportDescription.trim() || reportSubmitting}
              className="bg-clevr-dark-navy hover:bg-clevr-deep-teal text-white"
            >
              {reportSubmitting ? "Submitting..." : "Submit Report"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}
