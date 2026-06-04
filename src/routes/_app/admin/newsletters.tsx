import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";

export const Route = createFileRoute("/_app/admin/newsletters")({ component: AdminNewslettersPage });

function formatDate(ts: number) {
  return new Date(ts).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function fromDateInput(val: string, endOfDay = false): number {
  const d = new Date(val + "T00:00:00");
  if (endOfDay) {
    d.setHours(23, 59, 59, 999);
  }
  return d.getTime();
}

function AdminNewslettersPage() {
  const user = useQuery(api.users.getCurrentUser);
  const digests = useQuery(api.newsletters.list);
  const generateDraft = useMutation(api.newsletters.generateDraft);
  const updateDraft = useMutation(api.newsletters.updateDraft);
  const approveMut = useMutation(api.newsletters.approve);
  const markSentMut = useMutation(api.newsletters.markSent);
  const deleteDraftMut = useMutation(api.newsletters.deleteDraft);
  const { toast } = useToast();

  // Generate dialog state
  const [generateOpen, setGenerateOpen] = useState(false);
  const [genStart, setGenStart] = useState("");
  const [genEnd, setGenEnd] = useState("");
  const [genSubject, setGenSubject] = useState("");
  const [generating, setGenerating] = useState(false);

  // Edit dialog state
  const [editOpen, setEditOpen] = useState(false);
  const [editId, setEditId] = useState<Id<"newsletterDigests"> | null>(null);
  const [editSubject, setEditSubject] = useState("");
  const [editHtml, setEditHtml] = useState("");

  // Preview dialog state
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewHtml, setPreviewHtml] = useState("");
  const [previewSubject, setPreviewSubject] = useState("");

  if (user === undefined)
    return (
      <div className="p-8 text-center text-muted-foreground">Loading...</div>
    );
  if (!user || !(user.roles ?? []).includes("admin")) {
    return (
      <div className="p-8 text-center">
        <h1 className="text-2xl font-bold text-destructive">Access Denied</h1>
      </div>
    );
  }

  const drafts = digests?.filter((d) => d.status === "draft") ?? [];
  const history =
    digests?.filter((d) => d.status === "approved" || d.status === "sent") ??
    [];

  const handleGenerate = async () => {
    if (!genStart || !genEnd || !genSubject.trim()) {
      toast({
        title: "Missing fields",
        description: "Please fill in all fields.",
        variant: "destructive",
      });
      return;
    }
    setGenerating(true);
    try {
      await generateDraft({
        periodStart: fromDateInput(genStart),
        periodEnd: fromDateInput(genEnd, true),
        subject: genSubject.trim(),
      });
      toast({ title: "Draft generated" });
      setGenerateOpen(false);
      setGenStart("");
      setGenEnd("");
      setGenSubject("");
    } catch (e) {
      toast({
        title: "Error",
        description: String(e),
        variant: "destructive",
      });
    } finally {
      setGenerating(false);
    }
  };

  const openEdit = (digest: NonNullable<typeof digests>[number]) => {
    setEditId(digest._id);
    setEditSubject(digest.subject);
    setEditHtml(digest.htmlContent);
    setEditOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!editId) return;
    try {
      await updateDraft({
        id: editId,
        subject: editSubject,
        htmlContent: editHtml,
      });
      toast({ title: "Draft updated" });
      setEditOpen(false);
    } catch (e) {
      toast({
        title: "Error",
        description: String(e),
        variant: "destructive",
      });
    }
  };

  const openPreview = (digest: NonNullable<typeof digests>[number]) => {
    setPreviewSubject(digest.subject);
    setPreviewHtml(digest.htmlContent);
    setPreviewOpen(true);
  };

  const handleApprove = async (id: Id<"newsletterDigests">) => {
    try {
      await approveMut({ id });
      toast({ title: "Newsletter approved" });
    } catch (e) {
      toast({
        title: "Error",
        description: String(e),
        variant: "destructive",
      });
    }
  };

  const handleMarkSent = async (id: Id<"newsletterDigests">) => {
    try {
      await markSentMut({ id });
      toast({ title: "Newsletter marked as sent" });
    } catch (e) {
      toast({
        title: "Error",
        description: String(e),
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (id: Id<"newsletterDigests">) => {
    try {
      await deleteDraftMut({ id });
      toast({ title: "Draft deleted" });
    } catch (e) {
      toast({
        title: "Error",
        description: String(e),
        variant: "destructive",
      });
    }
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case "draft":
        return <Badge variant="secondary">Draft</Badge>;
      case "approved":
        return (
          <Badge variant="outline" className="border-blue-500 text-blue-600">
            Approved
          </Badge>
        );
      case "sent":
        return (
          <Badge variant="default" className="bg-green-600 hover:bg-green-700">
            Sent
          </Badge>
        );
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Newsletter Digests</h1>
        <Button onClick={() => setGenerateOpen(true)}>
          Generate New Draft
        </Button>
      </div>

      {/* Generate Dialog */}
      <Dialog open={generateOpen} onOpenChange={setGenerateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Generate Newsletter Draft</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Period Start</Label>
              <Input
                type="date"
                value={genStart}
                onChange={(e) => setGenStart(e.target.value)}
              />
            </div>
            <div>
              <Label>Period End</Label>
              <Input
                type="date"
                value={genEnd}
                onChange={(e) => setGenEnd(e.target.value)}
              />
            </div>
            <div>
              <Label>Subject Line</Label>
              <Input
                value={genSubject}
                onChange={(e) => setGenSubject(e.target.value)}
                placeholder="e.g. Weekly Knowledge Digest - Feb 3-7"
              />
            </div>
            <Button
              onClick={handleGenerate}
              className="w-full"
              disabled={generating}
            >
              {generating ? "Generating..." : "Generate Draft"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Draft</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Subject</Label>
              <Input
                value={editSubject}
                onChange={(e) => setEditSubject(e.target.value)}
              />
            </div>
            <div>
              <Label>HTML Content</Label>
              <Textarea
                value={editHtml}
                onChange={(e) => setEditHtml(e.target.value)}
                rows={16}
                className="font-mono text-sm"
              />
            </div>
            <Button onClick={handleSaveEdit} className="w-full">
              Save Changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{previewSubject}</DialogTitle>
          </DialogHeader>
          <div
            className="border rounded-lg p-6 bg-white"
            dangerouslySetInnerHTML={{ __html: previewHtml }}
          />
        </DialogContent>
      </Dialog>

      {/* Tabs */}
      <Tabs defaultValue="drafts">
        <TabsList>
          <TabsTrigger value="drafts">
            Drafts ({drafts.length})
          </TabsTrigger>
          <TabsTrigger value="history">
            History ({history.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="drafts">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Subject</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {drafts.map((digest) => (
                <TableRow key={digest._id}>
                  <TableCell className="font-medium">
                    {digest.subject}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {formatDate(digest.periodStart)} -{" "}
                    {formatDate(digest.periodEnd)}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {formatDate(digest.createdAt)}
                  </TableCell>
                  <TableCell>{statusBadge(digest.status)}</TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEdit(digest)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openPreview(digest)}
                    >
                      Preview
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleApprove(digest._id)}
                    >
                      Approve
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm">
                          Delete
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            Delete this draft?
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            This will permanently delete the draft newsletter
                            &quot;{digest.subject}&quot;.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(digest._id)}
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))}
              {drafts.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="text-center text-muted-foreground py-8"
                  >
                    No drafts. Click &quot;Generate New Draft&quot; to create
                    one.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TabsContent>

        <TabsContent value="history">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Subject</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Sent At</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {history.map((digest) => (
                <TableRow key={digest._id}>
                  <TableCell className="font-medium">
                    {digest.subject}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {formatDate(digest.periodStart)} -{" "}
                    {formatDate(digest.periodEnd)}
                  </TableCell>
                  <TableCell>{statusBadge(digest.status)}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {digest.sentAt ? formatDate(digest.sentAt) : "--"}
                  </TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openPreview(digest)}
                    >
                      Preview
                    </Button>
                    {digest.status === "approved" && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleMarkSent(digest._id)}
                      >
                        Mark as Sent
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {history.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="text-center text-muted-foreground py-8"
                  >
                    No approved or sent newsletters yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TabsContent>
      </Tabs>
    </div>
  );
}
