import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id, Doc } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import { DifficultyBadge } from "@/components/articles/difficulty-badge";
import { ArticleForm } from "@/components/articles/article-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ARTICLE_STATUSES,
  VALID_STATUS_TRANSITIONS,
  type ArticleStatus,
} from "@/lib/constants";
import {
  ImageIcon, Plus, BookOpen, Trash2, Search,
  AlertTriangle, Star, ClipboardList, Copy,
} from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  draft: "bg-gray-200 text-gray-700",
  scheduled: "bg-blue-100 text-blue-700",
  published: "bg-green-100 text-green-700",
  pushed: "bg-purple-100 text-purple-700",
  archived: "bg-yellow-100 text-yellow-700",
  deprecated: "bg-red-100 text-red-700",
};

function formatDate(timestamp: number): string {
  const d = new Date(timestamp);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export const Route = createFileRoute("/_app/creator/")({ component: CreatorPage });

function CreatorPage() {
  const user = useQuery(api.users.getCurrentUser);
  const articles = useQuery(api.articles.list, {});
  const domains = useQuery(api.domains.list);
  const needsAttention = useQuery(api.articles.getNeedsAttention, {});
  const taskStats = useQuery(api.resourceTasks.getStats, {});
  const updateStatus = useMutation(api.articles.updateStatus);
  const removeArticle = useMutation(api.articles.remove);
  const duplicateArticle = useMutation(api.articles.duplicate);
  const { toast } = useToast();

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [editingId, setEditingId] = useState<Id<"articles"> | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  // Learning Paths state
  const creatorPaths = useQuery(api.learningPaths.getCreatorPaths);
  const publishedArticles = useQuery(api.articles.list, { status: "published" });
  const createPath = useMutation(api.learningPaths.create);
  const updatePathStatus = useMutation(api.learningPaths.updateStatus);
  const addPathItem = useMutation(api.learningPaths.addItem);
  const removePathItem = useMutation(api.learningPaths.removeItem);
  const [newPathName, setNewPathName] = useState("");
  const [newPathDescription, setNewPathDescription] = useState("");
  const [newPathDomainId, setNewPathDomainId] = useState<string>("");
  const [managingPathId, setManagingPathId] = useState<Id<"learningPaths"> | null>(null);
  const [manageDialogOpen, setManageDialogOpen] = useState(false);
  const [articleSearchText, setArticleSearchText] = useState("");
  const managingPath = useQuery(
    api.learningPaths.getById,
    managingPathId ? { id: managingPathId } : "skip"
  );

  if (user === undefined) {
    return <div className="p-8 text-center text-muted-foreground">Loading...</div>;
  }
  if (!user || (!(user.roles ?? []).includes("contentCreator") && !(user.roles ?? []).includes("admin"))) {
    return (
      <div className="p-8 text-center">
        <h1 className="text-2xl font-bold text-destructive">Access Denied</h1>
        <p className="text-muted-foreground mt-2">You need the Content Creator role to access this page.</p>
      </div>
    );
  }

  // Admins see all articles; content creators see articles in their assigned domains
  const isAdmin = (user.roles ?? []).includes("admin");
  const myArticles = (articles ?? []).filter((a: Doc<"articles">) =>
    isAdmin
      ? true
      : user.curatorDomainIds?.includes(a.domainId) ?? false
  );
  const filteredArticles = statusFilter === "all"
    ? myArticles
    : myArticles.filter((a: Doc<"articles">) => a.status === statusFilter);

  const getDomainName = (domainId: Id<"domains">) => {
    return domains?.find((d: Doc<"domains">) => d._id === domainId)?.name ?? "Unknown";
  };

  const handleStatusChange = async (articleId: Id<"articles">, newStatus: string) => {
    try {
      await updateStatus({ id: articleId, newStatus: newStatus as ArticleStatus });
      toast({ title: `Status changed to ${newStatus}` });
    } catch (e) {
      toast({ title: "Error", description: String(e), variant: "destructive" });
    }
  };

  const handleDelete = async (id: Id<"articles">) => {
    try {
      await removeArticle({ id });
      toast({ title: "Article deleted" });
    } catch (e) {
      toast({ title: "Error", description: String(e), variant: "destructive" });
    }
  };

  const openEdit = (id: Id<"articles">) => {
    setEditingId(id);
    setEditDialogOpen(true);
  };

  const handleDuplicate = async (id: Id<"articles">) => {
    try {
      await duplicateArticle({ id });
      toast({ title: "Article duplicated as draft" });
    } catch (e) {
      toast({ title: "Error", description: String(e), variant: "destructive" });
    }
  };

  const ninetyDaysAgo = Date.now() - 90 * 24 * 60 * 60 * 1000;
  const isStale = (article: Doc<"articles">) =>
    article.updatedAt < ninetyDaysAgo &&
    (article.status === "published" || article.status === "pushed");

  const staleCount = (needsAttention ?? []).filter((n) =>
    n.reasons.includes("stale")
  ).length;
  const lowRatedCount = (needsAttention ?? []).filter((n) =>
    n.reasons.includes("low_rated")
  ).length;
  const openTaskCount = (taskStats?.reported ?? 0) + (taskStats?.in_progress ?? 0);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-heading-xl text-clevr-dark-navy">Creator Dashboard</h1>
        <p className="text-body text-muted-foreground mt-1">
          Create and manage your articles.
        </p>
      </div>

      <Tabs defaultValue="my-articles">
        <TabsList>
          <TabsTrigger value="my-articles">My Articles</TabsTrigger>
          <TabsTrigger value="create-new">Create New</TabsTrigger>
          <TabsTrigger value="learning-paths">Learning Paths</TabsTrigger>
        </TabsList>

        {/* My Articles Tab */}
        <TabsContent value="my-articles" className="space-y-4 mt-4">
          {/* Needs Attention Section */}
          {(staleCount > 0 || lowRatedCount > 0 || openTaskCount > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card
                className={`cursor-pointer transition-colors ${staleCount > 0 ? "border-orange-300 hover:bg-orange-50" : ""}`}
                onClick={() => staleCount > 0 && setStatusFilter("published")}
              >
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Stale Articles</CardTitle>
                  <AlertTriangle className="h-4 w-4 text-orange-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{staleCount}</div>
                  <p className="text-xs text-muted-foreground">Not updated in 90+ days</p>
                </CardContent>
              </Card>
              <Card
                className={`cursor-pointer transition-colors ${lowRatedCount > 0 ? "border-red-300 hover:bg-red-50" : ""}`}
                onClick={() => lowRatedCount > 0 && setStatusFilter("all")}
              >
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Low-Rated Articles</CardTitle>
                  <Star className="h-4 w-4 text-red-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{lowRatedCount}</div>
                  <p className="text-xs text-muted-foreground">Avg rating below 2.5</p>
                </CardContent>
              </Card>
              <Card
                className="cursor-pointer transition-colors hover:bg-blue-50"
                onClick={() => {
                  window.location.href = "/creator/tasks";
                }}
              >
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Open Tasks</CardTitle>
                  <ClipboardList className="h-4 w-4 text-blue-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{openTaskCount}</div>
                  <p className="text-xs text-muted-foreground">Reported issues to resolve</p>
                </CardContent>
              </Card>
            </div>
          )}

          <div className="flex items-center gap-3">
            <span className="text-body-sm text-muted-foreground">Filter by status:</span>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                {ARTICLE_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="text-body-sm text-muted-foreground ml-auto">
              {filteredArticles.length} article{filteredArticles.length !== 1 ? "s" : ""}
            </span>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Domain</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Difficulty</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredArticles.map((article: Doc<"articles">) => {
                const validTransitions = VALID_STATUS_TRANSITIONS[article.status] ?? [];
                return (
                  <TableRow key={article._id}>
                    <TableCell className="font-medium max-w-[250px]">
                      <div className="flex items-center gap-2">
                        <span className="truncate">{article.title}</span>
                        {article.coverImage && (
                          <ImageIcon className="h-4 w-4 shrink-0 text-clevr-medium-teal" />
                        )}
                        {isStale(article) && (
                          <Badge variant="outline" className="bg-orange-100 text-orange-700 shrink-0 text-[10px]">
                            Stale
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {getDomainName(article.domainId)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={STATUS_COLORS[article.status] ?? ""}
                      >
                        {article.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <DifficultyBadge difficulty={article.difficulty} />
                    </TableCell>
                    <TableCell className="text-muted-foreground text-body-sm">
                      {formatDate(article.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEdit(article._id)}
                        >
                          Edit
                        </Button>

                        {validTransitions.length > 0 && (
                          <Select
                            key={`${article._id}-${article.status}`}
                            onValueChange={(v) => handleStatusChange(article._id, v)}
                          >
                            <SelectTrigger className="w-32 h-8 text-xs">
                              <SelectValue placeholder="Change status" />
                            </SelectTrigger>
                            <SelectContent>
                              {validTransitions.map((s: string) => (
                                <SelectItem key={s} value={s}>
                                  {s.charAt(0).toUpperCase() + s.slice(1)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDuplicate(article._id)}
                          title="Duplicate article"
                        >
                          <Copy className="h-3 w-3" />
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
                                Delete &quot;{article.title}&quot;?
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDelete(article._id)}
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              {filteredArticles.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="text-center text-muted-foreground py-8"
                  >
                    No articles found. Create your first one!
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TabsContent>

        {/* Create New Tab */}
        <TabsContent value="create-new" className="mt-4">
          <ArticleForm />
        </TabsContent>

        {/* Learning Paths Tab */}
        <TabsContent value="learning-paths" className="space-y-6 mt-4">
          {/* Create New Learning Path Form */}
          <div className="bg-white rounded-lg shadow-card p-6">
            <h3 className="text-heading-lg text-clevr-dark-navy mb-4 flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Create New Learning Path
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="lp-name">Name</Label>
                <Input
                  id="lp-name"
                  placeholder="e.g., React Testing 101"
                  value={newPathName}
                  onChange={(e) => setNewPathName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lp-domain">Domain</Label>
                <Select value={newPathDomainId} onValueChange={setNewPathDomainId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select domain" />
                  </SelectTrigger>
                  <SelectContent>
                    {(domains ?? [])
                      .filter((d: Doc<"domains">) =>
                        isAdmin || (user.curatorDomainIds?.includes(d._id) ?? false)
                      )
                      .map((d: Doc<"domains">) => (
                        <SelectItem key={d._id} value={d._id}>
                          {d.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="lp-description">Description</Label>
                <Textarea
                  id="lp-description"
                  placeholder="What will learners gain from this path?"
                  value={newPathDescription}
                  onChange={(e) => setNewPathDescription(e.target.value)}
                  rows={2}
                />
              </div>
              <div className="md:col-span-2">
                <Button
                  onClick={async () => {
                    if (!newPathName.trim() || !newPathDomainId) {
                      toast({ title: "Please fill in name and domain", variant: "destructive" });
                      return;
                    }
                    try {
                      await createPath({
                        name: newPathName.trim(),
                        description: newPathDescription.trim() || undefined,
                        domainId: newPathDomainId as Id<"domains">,
                        status: "draft",
                      });
                      setNewPathName("");
                      setNewPathDescription("");
                      setNewPathDomainId("");
                      toast({ title: "Learning path created!" });
                    } catch (e) {
                      toast({ title: "Error", description: String(e), variant: "destructive" });
                    }
                  }}
                  className="bg-clevr-dark-navy hover:bg-clevr-dark-navy/90"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create Learning Path
                </Button>
              </div>
            </div>
          </div>

          {/* My Learning Paths List */}
          <div>
            <h3 className="text-heading-lg text-clevr-dark-navy mb-4 flex items-center gap-2">
              <BookOpen className="h-5 w-5" />
              My Learning Paths
            </h3>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Domain</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(creatorPaths ?? []).map(
                  (path: {
                    _id: string;
                    name: string;
                    domainName: string;
                    domainColor?: string;
                    status: string;
                    itemCount: number;
                    createdAt: number;
                    domainId: string;
                  }) => {
                    const lpStatusTransitions: Record<string, string[]> = {
                      draft: ["active", "archived"],
                      active: ["archived"],
                      archived: ["active"],
                    };
                    const validLpTransitions = lpStatusTransitions[path.status] ?? [];

                    return (
                      <TableRow key={path._id}>
                        <TableCell className="font-medium">{path.name}</TableCell>
                        <TableCell>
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
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={
                              path.status === "active"
                                ? "bg-green-100 text-green-700"
                                : path.status === "draft"
                                  ? "bg-gray-200 text-gray-700"
                                  : "bg-yellow-100 text-yellow-700"
                            }
                          >
                            {path.status}
                          </Badge>
                        </TableCell>
                        <TableCell>{path.itemCount} articles</TableCell>
                        <TableCell className="text-muted-foreground text-body-sm">
                          {formatDate(path.createdAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setManagingPathId(path._id as Id<"learningPaths">);
                                setManageDialogOpen(true);
                              }}
                            >
                              Manage
                            </Button>
                            {validLpTransitions.length > 0 && (
                              <Select
                                key={`${path._id}-${path.status}`}
                                onValueChange={async (v) => {
                                  try {
                                    await updatePathStatus({
                                      id: path._id as Id<"learningPaths">,
                                      newStatus: v,
                                    });
                                    toast({ title: `Status changed to ${v}` });
                                  } catch (e) {
                                    toast({
                                      title: "Error",
                                      description: String(e),
                                      variant: "destructive",
                                    });
                                  }
                                }}
                              >
                                <SelectTrigger className="w-32 h-8 text-xs">
                                  <SelectValue placeholder="Change status" />
                                </SelectTrigger>
                                <SelectContent>
                                  {validLpTransitions.map((s: string) => (
                                    <SelectItem key={s} value={s}>
                                      {s.charAt(0).toUpperCase() + s.slice(1)}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  }
                )}
                {(creatorPaths ?? []).length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="text-center text-muted-foreground py-8"
                    >
                      No learning paths yet. Create your first one above!
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Article</DialogTitle>
          </DialogHeader>
          {editingId && (
            <ArticleForm
              articleId={editingId}
              onSuccess={() => setEditDialogOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Manage Learning Path Dialog */}
      <Dialog open={manageDialogOpen} onOpenChange={setManageDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Manage: {managingPath?.name ?? "Learning Path"}
            </DialogTitle>
          </DialogHeader>
          {managingPath && (
            <div className="space-y-4">
              {/* Current Items */}
              <div>
                <h4 className="text-body font-semibold text-clevr-dark-navy mb-2">
                  Articles in this path ({managingPath.items.length})
                </h4>
                {managingPath.items.length === 0 ? (
                  <p className="text-body-sm text-muted-foreground py-4 text-center">
                    No articles added yet. Search below to add articles.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {managingPath.items.map(
                      (
                        item: {
                          _id: string;
                          order: number;
                          articleTitle: string;
                          articleEstimatedReadTime?: number;
                          estimatedTime?: number;
                          notes?: string;
                        },
                        index: number
                      ) => (
                        <div
                          key={item._id}
                          className="flex items-center gap-3 p-3 bg-clevr-light-gray/50 rounded-lg"
                        >
                          <span className="text-tiny text-muted-foreground font-mono w-6 text-center">
                            {index + 1}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-body-sm font-medium truncate">
                              {item.articleTitle}
                            </p>
                            {item.notes && (
                              <p className="text-tiny text-muted-foreground italic truncate">
                                {item.notes}
                              </p>
                            )}
                          </div>
                          <span className="text-tiny text-muted-foreground shrink-0">
                            {item.estimatedTime ?? item.articleEstimatedReadTime ?? "?"} min
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive shrink-0 h-8 w-8 p-0"
                            onClick={async () => {
                              try {
                                await removePathItem({
                                  itemId: item._id as Id<"learningPathItems">,
                                });
                                toast({ title: "Article removed from path" });
                              } catch (e) {
                                toast({
                                  title: "Error",
                                  description: String(e),
                                  variant: "destructive",
                                });
                              }
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>

              {/* Add Articles */}
              <div>
                <h4 className="text-body font-semibold text-clevr-dark-navy mb-2">
                  Add Articles
                </h4>
                <div className="relative mb-3">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search published articles..."
                    value={articleSearchText}
                    onChange={(e) => setArticleSearchText(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <div className="max-h-48 overflow-y-auto space-y-1">
                  {(publishedArticles ?? [])
                    .filter(
                      (a: { _id: string; title: string; domainId: string }) => {
                        // Filter by search text
                        if (
                          articleSearchText.trim() &&
                          !a.title
                            .toLowerCase()
                            .includes(articleSearchText.toLowerCase())
                        ) {
                          return false;
                        }
                        // Exclude articles already in the path
                        const existingIds = new Set(
                          managingPath.items.map(
                            (i: { articleId: string }) => i.articleId
                          )
                        );
                        return !existingIds.has(a._id);
                      }
                    )
                    .slice(0, 20)
                    .map(
                      (article: {
                        _id: string;
                        title: string;
                        domainName?: string;
                        estimatedReadTime: number;
                      }) => (
                        <div
                          key={article._id}
                          className="flex items-center justify-between p-2 hover:bg-clevr-light-gray/50 rounded"
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-body-sm truncate">
                              {article.title}
                            </p>
                            <p className="text-tiny text-muted-foreground">
                              {article.estimatedReadTime} min read
                            </p>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={async () => {
                              try {
                                await addPathItem({
                                  pathId: managingPathId!,
                                  articleId: article._id as Id<"articles">,
                                });
                                toast({ title: "Article added to path" });
                              } catch (e) {
                                toast({
                                  title: "Error",
                                  description: String(e),
                                  variant: "destructive",
                                });
                              }
                            }}
                          >
                            <Plus className="h-4 w-4 mr-1" />
                            Add
                          </Button>
                        </div>
                      )
                    )}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
