import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import { Check, X, ExternalLink, MessageSquare, Inbox } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  approved: "bg-green-100 text-green-700",
  rejected: "bg-red-100 text-red-700",
};

function formatDate(timestamp: number): string {
  const d = new Date(timestamp);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export const Route = createFileRoute("/_app/creator/submissions")({ component: SubmissionsPage });

function SubmissionsPage() {
  const user = useQuery(api.users.getCurrentUser);
  const pending = useQuery(api.submissions.listPending, {});
  const reviewed = useQuery(api.submissions.listReviewed, {});
  const domains = useQuery(api.domains.list);
  const approveMut = useMutation(api.submissions.approve);
  const rejectMut = useMutation(api.submissions.reject);
  const { toast } = useToast();

  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);
  const [reviewAction, setReviewAction] = useState<"approve" | "reject">("approve");
  const [reviewTargetId, setReviewTargetId] = useState<Id<"articleSubmissions"> | null>(null);
  const [reviewNote, setReviewNote] = useState("");

  if (user === undefined) {
    return <div className="p-8 text-center text-muted-foreground">Loading...</div>;
  }

  if (!user || (!(user.roles ?? []).includes("contentCreator") && !(user.roles ?? []).includes("admin"))) {
    return (
      <div className="p-8 text-center">
        <h1 className="text-2xl font-bold text-destructive">Access Denied</h1>
        <p className="text-muted-foreground mt-2">
          You need the Content Creator role to access this page.
        </p>
      </div>
    );
  }

  const getDomainName = (domainId?: Id<"domains">) => {
    if (!domainId || !domains) return null;
    const domain = domains.find((d) => d._id === domainId);
    return domain?.name ?? null;
  };

  const openReviewDialog = (id: Id<"articleSubmissions">, action: "approve" | "reject") => {
    setReviewTargetId(id);
    setReviewAction(action);
    setReviewNote("");
    setReviewDialogOpen(true);
  };

  const handleReview = async () => {
    if (!reviewTargetId) return;
    try {
      if (reviewAction === "approve") {
        await approveMut({ id: reviewTargetId, reviewNote: reviewNote.trim() || undefined });
        toast({ title: "Submission approved" });
      } else {
        await rejectMut({ id: reviewTargetId, reviewNote: reviewNote.trim() || undefined });
        toast({ title: "Submission rejected" });
      }
      setReviewDialogOpen(false);
    } catch (e: unknown) {
      toast({ title: "Error", description: (e as Error).message, variant: "destructive" });
    }
  };

  const renderSubmissionRow = (
    submission: NonNullable<typeof pending>[number] | NonNullable<typeof reviewed>[number],
    showActions: boolean
  ) => {
    const domainName = getDomainName(submission.suggestedDomainId);
    return (
      <TableRow key={submission._id}>
        <TableCell className="max-w-xs">
          <a
            href={submission.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-blue-600 hover:underline flex items-center gap-1 truncate"
          >
            {submission.url}
            <ExternalLink className="h-3 w-3 shrink-0" />
          </a>
        </TableCell>
        <TableCell className="text-sm max-w-[200px] truncate">
          {submission.note || <span className="text-muted-foreground">-</span>}
        </TableCell>
        <TableCell>
          {domainName ? (
            <Badge variant="outline">{domainName}</Badge>
          ) : (
            <span className="text-muted-foreground text-sm">-</span>
          )}
        </TableCell>
        <TableCell className="text-sm">
          {"submitterName" in submission ? submission.submitterName : "-"}
        </TableCell>
        <TableCell className="text-sm text-muted-foreground">
          {formatDate(submission.createdAt)}
        </TableCell>
        <TableCell>
          <Badge className={STATUS_COLORS[submission.status]}>
            {submission.status}
          </Badge>
        </TableCell>
        <TableCell>
          {showActions ? (
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => openReviewDialog(submission._id, "approve")}
                title="Approve"
              >
                <Check className="h-4 w-4 text-green-600" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => openReviewDialog(submission._id, "reject")}
                title="Reject"
              >
                <X className="h-4 w-4 text-red-600" />
              </Button>
            </div>
          ) : (
            "reviewNote" in submission && submission.reviewNote ? (
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <MessageSquare className="h-3 w-3" />
                {submission.reviewNote}
              </span>
            ) : null
          )}
        </TableCell>
      </TableRow>
    );
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Article Submissions</h1>
        <p className="text-muted-foreground">
          Review articles submitted by employees
        </p>
      </div>

      <Tabs defaultValue="pending">
        <TabsList>
          <TabsTrigger value="pending">
            Pending
            {pending && pending.length > 0 && (
              <Badge variant="secondary" className="ml-2 text-xs">
                {pending.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="reviewed">Reviewed</TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="mt-4">
          {pending === undefined ? (
            <p className="text-muted-foreground">Loading...</p>
          ) : pending.length === 0 ? (
            <div className="py-12 text-center">
              <Inbox className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium">No pending submissions</h3>
              <p className="text-muted-foreground mt-1">All caught up.</p>
            </div>
          ) : (
            <div className="border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>URL</TableHead>
                    <TableHead>Note</TableHead>
                    <TableHead>Domain</TableHead>
                    <TableHead>Submitter</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pending.map((s) => renderSubmissionRow(s, true))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="reviewed" className="mt-4">
          {reviewed === undefined ? (
            <p className="text-muted-foreground">Loading...</p>
          ) : reviewed.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-muted-foreground">No reviewed submissions yet.</p>
            </div>
          ) : (
            <div className="border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>URL</TableHead>
                    <TableHead>Note</TableHead>
                    <TableHead>Domain</TableHead>
                    <TableHead>Submitter</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Review Note</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reviewed.map((s) => renderSubmissionRow(s, false))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Review dialog */}
      <Dialog open={reviewDialogOpen} onOpenChange={setReviewDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {reviewAction === "approve" ? "Approve" : "Reject"} Submission
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Review Note (optional)</label>
              <Textarea
                value={reviewNote}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setReviewNote(e.target.value)}
                placeholder={
                  reviewAction === "approve"
                    ? "Any notes for the submitter..."
                    : "Reason for rejection..."
                }
              />
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setReviewDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleReview}
                variant={reviewAction === "approve" ? "default" : "destructive"}
              >
                {reviewAction === "approve" ? "Approve" : "Reject"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
