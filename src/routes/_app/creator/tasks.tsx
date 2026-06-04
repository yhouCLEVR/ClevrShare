import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import {
  AlertCircle, Clock, CheckCircle2, TrendingUp,
  Play, XCircle, ArrowRight, ChevronLeft, ChevronRight,
} from "lucide-react";

export const Route = createFileRoute("/_app/creator/tasks")({ component: CreatorTasksPage });

const TYPE_LABELS: Record<string, string> = {
  problem: "Problem",
  suggestion: "Suggestion",
  stale_content: "Stale Content",
  broken_link: "Broken Link",
};

const TYPE_COLORS: Record<string, string> = {
  problem: "bg-red-100 text-red-700",
  suggestion: "bg-blue-100 text-blue-700",
  stale_content: "bg-yellow-100 text-yellow-700",
  broken_link: "bg-orange-100 text-orange-700",
};

const SEVERITY_COLORS: Record<string, string> = {
  low: "bg-gray-100 text-gray-600",
  medium: "bg-yellow-100 text-yellow-700",
  high: "bg-red-100 text-red-700",
};

const STATUS_COLORS: Record<string, string> = {
  reported: "bg-orange-100 text-orange-700",
  in_progress: "bg-blue-100 text-blue-700",
  closed: "bg-green-100 text-green-700",
};

const ITEMS_PER_PAGE = 20;

function formatDate(timestamp: number): string {
  const d = new Date(timestamp);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

type TaskItem = {
  _id: Id<"resourceTasks">;
  type: string;
  description: string;
  severity?: string;
  status: string;
  articleTitle: string;
  reporterName: string;
  createdAt: number;
  resolution?: string;
  resourceId: Id<"articles">;
};

function KanbanColumn({
  title,
  icon,
  tasks,
  color,
  onTaskClick,
}: {
  title: string;
  icon: React.ReactNode;
  tasks: TaskItem[];
  color: string;
  onTaskClick: (task: TaskItem) => void;
}) {
  return (
    <div className="flex-1 min-w-[280px]">
      <div className={`flex items-center gap-2 mb-3 px-3 py-2 rounded-t-lg ${color}`}>
        {icon}
        <span className="font-semibold text-sm">{title}</span>
        <Badge variant="secondary" className="ml-auto text-xs">
          {tasks.length}
        </Badge>
      </div>
      <div className="space-y-2 max-h-[calc(100vh-360px)] overflow-y-auto px-1 pb-2">
        {tasks.map((task) => (
          <Card
            key={task._id}
            className="cursor-pointer hover:shadow-md transition-shadow border-l-4"
            style={{
              borderLeftColor:
                task.type === "problem" ? "#dc2626" :
                task.type === "broken_link" ? "#ea580c" :
                task.type === "stale_content" ? "#ca8a04" :
                "#2563eb",
            }}
            onClick={() => onTaskClick(task)}
          >
            <CardContent className="p-3 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <Badge variant="outline" className={`text-xs ${TYPE_COLORS[task.type] ?? ""}`}>
                  {TYPE_LABELS[task.type] ?? task.type}
                </Badge>
                {task.severity && (
                  <Badge variant="outline" className={`text-xs ${SEVERITY_COLORS[task.severity] ?? ""}`}>
                    {task.severity}
                  </Badge>
                )}
              </div>
              <p className="text-sm font-medium line-clamp-1">{task.articleTitle}</p>
              <p className="text-xs text-muted-foreground line-clamp-2">{task.description}</p>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{task.reporterName}</span>
                <span>{formatDate(task.createdAt)}</span>
              </div>
            </CardContent>
          </Card>
        ))}
        {tasks.length === 0 && (
          <p className="text-center text-sm text-muted-foreground py-8">No tasks</p>
        )}
      </div>
    </div>
  );
}

function CreatorTasksPage() {
  const user = useQuery(api.users.getCurrentUser);
  const tasks = useQuery(api.resourceTasks.listByCategory, {});
  const stats = useQuery(api.resourceTasks.getStats, {});
  const updateStatus = useMutation(api.resourceTasks.updateStatus);
  const addResolution = useMutation(api.resourceTasks.addResolution);
  const { toast } = useToast();

  // Default to "open" view (reported tasks only)
  const [viewMode, setViewMode] = useState<"kanban" | "list">("kanban");
  const [statusFilter, setStatusFilter] = useState("reported");
  const [detailTask, setDetailTask] = useState<TaskItem | null>(null);
  const [resolutionText, setResolutionText] = useState("");
  const [page, setPage] = useState(0);

  // Group tasks by status for Kanban
  const tasksByStatus = useMemo(() => {
    const all = (tasks ?? []) as TaskItem[];
    return {
      reported: all.filter((t) => t.status === "reported"),
      in_progress: all.filter((t) => t.status === "in_progress"),
      closed: all.filter((t) => t.status === "closed"),
    };
  }, [tasks]);

  // List view: filtered + paginated
  const filteredTasks = useMemo(() => {
    const all = (tasks ?? []) as TaskItem[];
    if (statusFilter === "all") return all;
    return all.filter((t) => t.status === statusFilter);
  }, [tasks, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / ITEMS_PER_PAGE));
  const paginatedTasks = filteredTasks.slice(page * ITEMS_PER_PAGE, (page + 1) * ITEMS_PER_PAGE);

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

  const handleAccept = async (taskId: Id<"resourceTasks">) => {
    try {
      await updateStatus({ id: taskId, newStatus: "in_progress" });
      toast({ title: "Task accepted - now in progress" });
      setDetailTask(null);
    } catch (e) {
      toast({ title: "Error", description: String(e), variant: "destructive" });
    }
  };

  const handleDismiss = async (taskId: Id<"resourceTasks">) => {
    try {
      await updateStatus({ id: taskId, newStatus: "closed" });
      toast({ title: "Task dismissed" });
      setDetailTask(null);
    } catch (e) {
      toast({ title: "Error", description: String(e), variant: "destructive" });
    }
  };

  // B-08: Revert an in_progress task back to reported
  const handleRevertToReported = async (taskId: Id<"resourceTasks">) => {
    try {
      await updateStatus({ id: taskId, newStatus: "reported" });
      toast({ title: "Task reverted to Reported" });
      setDetailTask(null);
    } catch (e) {
      toast({ title: "Error", description: String(e), variant: "destructive" });
    }
  };

  const handleResolve = async (taskId: Id<"resourceTasks">) => {
    if (!resolutionText.trim()) return;
    try {
      await addResolution({ id: taskId, resolution: resolutionText.trim() });
      toast({ title: "Task resolved and closed" });
      setDetailTask(null);
      setResolutionText("");
    } catch (e) {
      toast({ title: "Error", description: String(e), variant: "destructive" });
    }
  };

  const openDetail = (task: TaskItem) => {
    setDetailTask(task);
    setResolutionText("");
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-heading-xl text-clevr-dark-navy">Task Management</h1>
          <p className="text-body text-muted-foreground mt-1">
            Review and resolve reported issues for your domains.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={viewMode === "kanban" ? "default" : "outline"}
            size="sm"
            onClick={() => setViewMode("kanban")}
            className={viewMode === "kanban" ? "bg-clevr-dark-navy text-white" : ""}
          >
            Board
          </Button>
          <Button
            variant={viewMode === "list" ? "default" : "outline"}
            size="sm"
            onClick={() => setViewMode("list")}
            className={viewMode === "list" ? "bg-clevr-dark-navy text-white" : ""}
          >
            List
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Open Tasks</CardTitle>
            <AlertCircle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.reported ?? 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
            <Clock className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.in_progress ?? 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Resolved This Month</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.resolvedThisMonth ?? 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Closed</CardTitle>
            <TrendingUp className="h-4 w-4 text-clevr-medium-teal" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.closed ?? 0}</div>
          </CardContent>
        </Card>
      </div>

      {/* Kanban Board View */}
      {viewMode === "kanban" && (
        <div className="flex gap-4 overflow-x-auto pb-4">
          <KanbanColumn
            title="Reported"
            icon={<AlertCircle className="h-4 w-4" />}
            tasks={tasksByStatus.reported}
            color="bg-orange-50 text-orange-800"
            onTaskClick={openDetail}
          />
          <KanbanColumn
            title="In Progress"
            icon={<Clock className="h-4 w-4" />}
            tasks={tasksByStatus.in_progress}
            color="bg-blue-50 text-blue-800"
            onTaskClick={openDetail}
          />
          <KanbanColumn
            title="Closed"
            icon={<CheckCircle2 className="h-4 w-4" />}
            tasks={tasksByStatus.closed}
            color="bg-green-50 text-green-800"
            onTaskClick={openDetail}
          />
        </div>
      )}

      {/* List View */}
      {viewMode === "list" && (
        <>
          <Tabs value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(0); }}>
            <TabsList>
              <TabsTrigger value="reported">Open</TabsTrigger>
              <TabsTrigger value="in_progress">In Progress</TabsTrigger>
              <TabsTrigger value="closed">Closed</TabsTrigger>
              <TabsTrigger value="all">All</TabsTrigger>
            </TabsList>

            <TabsContent value={statusFilter} className="mt-4">
              <div className="space-y-2">
                {paginatedTasks.map((task) => (
                  <Card
                    key={task._id}
                    className="cursor-pointer hover:shadow-md transition-shadow"
                    onClick={() => openDetail(task)}
                  >
                    <CardContent className="p-4 flex items-center gap-4">
                      <div className="flex-shrink-0 flex items-center gap-2">
                        <Badge variant="outline" className={TYPE_COLORS[task.type] ?? ""}>
                          {TYPE_LABELS[task.type] ?? task.type}
                        </Badge>
                        {task.severity && (
                          <Badge variant="outline" className={SEVERITY_COLORS[task.severity] ?? ""}>
                            {task.severity}
                          </Badge>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{task.articleTitle}</p>
                        <p className="text-sm text-muted-foreground truncate">{task.description}</p>
                      </div>
                      <div className="flex-shrink-0 flex items-center gap-3 text-sm text-muted-foreground">
                        <span>{task.reporterName}</span>
                        <Badge variant="outline" className={STATUS_COLORS[task.status] ?? ""}>
                          {task.status.replace("_", " ")}
                        </Badge>
                        <span className="text-xs">{formatDate(task.createdAt)}</span>
                        <ArrowRight className="h-4 w-4" />
                      </div>
                    </CardContent>
                  </Card>
                ))}
                {paginatedTasks.length === 0 && (
                  <p className="text-center text-muted-foreground py-8">No tasks found.</p>
                )}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-4 mt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page === 0}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    Page {page + 1} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages - 1}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </>
      )}

      {/* Task Detail Dialog (ADM-03: action-based workflow) */}
      <Dialog open={!!detailTask} onOpenChange={(open) => !open && setDetailTask(null)}>
        <DialogContent className="max-w-lg">
          {detailTask && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Badge variant="outline" className={TYPE_COLORS[detailTask.type] ?? ""}>
                    {TYPE_LABELS[detailTask.type]}
                  </Badge>
                  <Badge variant="outline" className={STATUS_COLORS[detailTask.status] ?? ""}>
                    {detailTask.status.replace("_", " ")}
                  </Badge>
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground">Article</p>
                  <p className="font-medium">{detailTask.articleTitle}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Reporter</p>
                    <p className="font-medium">{detailTask.reporterName}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Severity</p>
                    {detailTask.severity ? (
                      <Badge variant="outline" className={SEVERITY_COLORS[detailTask.severity] ?? ""}>
                        {detailTask.severity}
                      </Badge>
                    ) : (
                      <span className="text-sm">Not set</span>
                    )}
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Created</p>
                    <p className="text-sm">{formatDate(detailTask.createdAt)}</p>
                  </div>
                </div>

                <div>
                  <p className="text-sm text-muted-foreground">Description</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm">{detailTask.description}</p>
                </div>

                {detailTask.resolution && (
                  <div>
                    <p className="text-sm text-muted-foreground">Resolution</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm">{detailTask.resolution}</p>
                  </div>
                )}

                {/* Resolution input for in_progress tasks */}
                {detailTask.status === "in_progress" && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Resolution</p>
                    <Textarea
                      value={resolutionText}
                      onChange={(e) => setResolutionText(e.target.value)}
                      placeholder="Describe how this issue was resolved..."
                      rows={3}
                    />
                  </div>
                )}
              </div>

              {/* Action-based workflow buttons */}
              <DialogFooter className="flex gap-2 sm:gap-2">
                {detailTask.status === "reported" && (
                  <>
                    <Button
                      variant="outline"
                      onClick={() => handleDismiss(detailTask._id)}
                      className="gap-1"
                    >
                      <XCircle className="h-4 w-4" />
                      Dismiss
                    </Button>
                    <Button
                      onClick={() => handleAccept(detailTask._id)}
                      className="gap-1 bg-clevr-dark-navy hover:bg-clevr-deep-teal text-white"
                    >
                      <Play className="h-4 w-4" />
                      Accept & Start
                    </Button>
                  </>
                )}
                {detailTask.status === "in_progress" && (
                  <>
                    {/* B-08: Revert to Reported button */}
                    <Button
                      variant="outline"
                      onClick={() => handleRevertToReported(detailTask._id)}
                      className="gap-1"
                    >
                      <ArrowRight className="h-4 w-4 rotate-180" />
                      Revert to Reported
                    </Button>
                    <Button
                      onClick={() => handleResolve(detailTask._id)}
                      disabled={!resolutionText.trim()}
                      className="gap-1 bg-clevr-dark-navy hover:bg-clevr-deep-teal text-white"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Resolve & Close
                    </Button>
                  </>
                )}
                {detailTask.status === "closed" && (
                  <p className="text-sm text-muted-foreground">This task has been closed.</p>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
