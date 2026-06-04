"use client";

import { useState } from "react";
import { Star, Heart, Share2, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { REACTION_CHIPS } from "@/lib/constants";
import {
  ThumbsUp,
  Wrench,
  Lightbulb,
  ArrowDown,
  ArrowUp,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";

const REACTION_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  ThumbsUp,
  Star,
  Wrench,
  Lightbulb,
  ArrowDown,
  ArrowUp,
};

interface ItemCompletionDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: {
    rating: number;
    liked: boolean;
    textFeedback?: string;
    reactions?: string[];
  }) => Promise<void>;
  articleTitle: string;
  articleId?: Id<"articles">;
}

export function ItemCompletionDialog({
  open,
  onClose,
  onSubmit,
  articleTitle,
  articleId,
}: ItemCompletionDialogProps) {
  const { toast } = useToast();
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [liked, setLiked] = useState(false);
  const [textFeedback, setTextFeedback] = useState("");
  const [selectedReactions, setSelectedReactions] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  // F-12: Share link generation
  const generateShareLink = useMutation(api.sharing.generateShareLink);
  // F-12: Reaction toggle
  const toggleReaction = useMutation(api.interactions.toggleReaction);

  const displayRating = hoverRating || rating;

  const handleToggleReaction = (reaction: string) => {
    setSelectedReactions((prev) =>
      prev.includes(reaction)
        ? prev.filter((r) => r !== reaction)
        : [...prev, reaction]
    );
  };

  const handleShare = async () => {
    if (!articleId || copied) return;
    try {
      const token = await generateShareLink({ articleId });
      const url = `${window.location.origin}/shared/${token}`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast({
        title: "Share link copied to clipboard!",
        description: "Anyone with this link can view the article.",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({
        title: "Failed to generate share link",
        variant: "destructive",
      });
    }
  };

  const handleSubmit = async () => {
    if (rating === 0) return;
    setSubmitting(true);
    try {
      // Submit the reactions to the backend separately
      if (articleId && selectedReactions.length > 0) {
        for (const reaction of selectedReactions) {
          await toggleReaction({ articleId, reaction });
        }
      }

      await onSubmit({
        rating,
        liked,
        textFeedback: textFeedback.trim() || undefined,
        reactions: selectedReactions.length > 0 ? selectedReactions : undefined,
      });
    } finally {
      setSubmitting(false);
      // Reset state
      setRating(0);
      setHoverRating(0);
      setLiked(false);
      setTextFeedback("");
      setSelectedReactions([]);
      setCopied(false);
    }
  };

  const handleClose = () => {
    setRating(0);
    setHoverRating(0);
    setLiked(false);
    setTextFeedback("");
    setSelectedReactions([]);
    setCopied(false);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && handleClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-clevr-dark-navy">
            Rate before completing
          </DialogTitle>
          <p className="text-body-sm text-muted-foreground mt-1 line-clamp-2">
            {articleTitle}
          </p>
        </DialogHeader>

        <div className="space-y-5 py-2">
          {/* Star Rating */}
          <div>
            <label className="text-body-sm font-medium text-clevr-dark-navy mb-2 block">
              How would you rate this source? <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => {
                const filled = star <= displayRating;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="hover:scale-110 transition-transform cursor-pointer p-0.5"
                  >
                    <Star
                      className={cn(
                        "h-7 w-7 transition-colors",
                        filled
                          ? "fill-engagement-champion text-engagement-champion"
                          : "fill-none text-clevr-cool-gray"
                      )}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Like Toggle */}
          <div>
            <label className="text-body-sm font-medium text-clevr-dark-navy mb-2 block">
              Did you find this helpful?
            </label>
            <Button
              type="button"
              variant={liked ? "default" : "outline"}
              size="sm"
              onClick={() => setLiked(!liked)}
              className={cn(
                liked && "bg-red-50 text-red-600 border-red-200 hover:bg-red-100"
              )}
            >
              <Heart
                className={cn(
                  "h-4 w-4 mr-1.5",
                  liked ? "fill-red-500 text-red-500" : ""
                )}
              />
              {liked ? "Liked" : "Like"}
            </Button>
          </div>

          {/* F-12: Emoji Reactions */}
          <div>
            <label className="text-body-sm font-medium text-clevr-dark-navy mb-2 block">
              Reactions
            </label>
            <div className="flex flex-wrap gap-2">
              {Object.entries(REACTION_CHIPS).map(([key, chip]) => {
                const Icon = REACTION_ICON_MAP[chip.icon];
                const isSelected = selectedReactions.includes(key);

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleToggleReaction(key)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-body-sm font-medium transition-all",
                      "border shadow-sm hover:scale-105 active:scale-95",
                      isSelected
                        ? "text-white border-transparent"
                        : "bg-white text-clevr-dark-navy border-clevr-cool-gray/40 hover:border-clevr-cool-gray"
                    )}
                    style={
                      isSelected
                        ? { backgroundColor: chip.color, borderColor: chip.color }
                        : undefined
                    }
                  >
                    {Icon && <Icon className="h-3.5 w-3.5" />}
                    <span>{chip.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Text Feedback */}
          <div>
            <label className="text-body-sm font-medium text-clevr-dark-navy mb-2 block">
              Any feedback? <span className="text-muted-foreground font-normal">(optional)</span>
            </label>
            <Textarea
              value={textFeedback}
              onChange={(e) => setTextFeedback(e.target.value)}
              placeholder="Share your thoughts on this source..."
              rows={3}
              className="resize-none"
            />
          </div>

          {/* F-12: Share button */}
          {articleId && (
            <div>
              <label className="text-body-sm font-medium text-clevr-dark-navy mb-2 block">
                Share with colleagues
              </label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleShare}
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 mr-1.5" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Share2 className="h-4 w-4 mr-1.5" />
                    Copy share link
                  </>
                )}
              </Button>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="ghost" onClick={handleClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={rating === 0 || submitting}
            className="bg-green-600 hover:bg-green-700 text-white"
          >
            {submitting ? "Completing..." : "Complete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
