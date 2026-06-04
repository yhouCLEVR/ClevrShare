import { useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import { MessageSquarePlus, Info } from "lucide-react";

const CATEGORIES = [
  { value: "bug", label: "Bug Report" },
  { value: "suggestion", label: "Suggestion" },
  { value: "question", label: "Question" },
] as const;

export function FeedbackWidget() {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<"bug" | "suggestion" | "question">("suggestion");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const submitFeedback = useMutation(api.feedback.submit);
  const { toast } = useToast();

  const handleSubmit = async () => {
    if (!description.trim()) return;
    setSubmitting(true);
    try {
      await submitFeedback({
        category,
        description: description.trim(),
        page: pathname,
      });
      toast({ title: "Feedback submitted", description: "Thank you for your feedback!" });
      setDescription("");
      setCategory("suggestion");
      setOpen(false);
    } catch (e) {
      toast({ title: "Error", description: String(e), variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-full bg-clevr-dark-navy text-white px-4 py-3 shadow-lg hover:bg-clevr-deep-teal transition-colors focus:outline-none focus:ring-2 focus:ring-clevr-teal-blue focus:ring-offset-2"
        aria-label="Send feedback"
      >
        <MessageSquarePlus className="h-5 w-5" />
        <span className="text-sm font-medium hidden sm:inline">Feedback</span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Send Feedback</DialogTitle>
          </DialogHeader>

          <div className="flex items-start gap-2 rounded-md bg-clevr-light-gray p-3">
            <Info className="h-4 w-4 text-clevr-medium-teal mt-0.5 flex-shrink-0" />
            <p className="text-xs text-muted-foreground">
              Your feedback goes to platform admins for review.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <Label>Category</Label>
              <Select
                value={category}
                onValueChange={(v) => setCategory(v as "bug" | "suggestion" | "question")}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Description *</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tell us what's on your mind..."
                rows={4}
              />
            </div>

            <p className="text-xs text-muted-foreground">
              Submitting from: {pathname}
            </p>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!description.trim() || submitting}
              className="bg-clevr-dark-navy hover:bg-clevr-deep-teal text-white"
            >
              {submitting ? "Sending..." : "Submit Feedback"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
