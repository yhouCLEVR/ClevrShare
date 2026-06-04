import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ClipboardCheck,
  PlayCircle,
  CheckCircle,
  AlertTriangle,
  Clock,
  BookOpen,
  GraduationCap,
  MessageSquare,
  ExternalLink,
  Undo2,
  EyeOff,
  AlarmClock,
  ChevronDown,
  ChevronRight,
  Video,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useToast } from "@/components/ui/use-toast";

export const Route = createFileRoute("/_app/my-tasks")({ component: MyTasksPage });

type AssignmentStatus = "assigned" | "in_progress" | "completed" | "overdue" | "ignored";

const STATUS_COLORS: Record<AssignmentStatus, string> = {
  assigned: "bg-blue-100 text-blue-800",
  in_progress: "bg-yellow-100 text-yellow-800",
  completed: "bg-green-100 text-green-800",
  overdue: "bg-red-100 text-red-800",
  ignored: "bg-gray-100 text-gray-600",
};

const STATUS_LABELS: Record<AssignmentStatus, string> = {
  assigned: "Assigned",
  in_progress: "In Progress",
  completed: "Completed",
  overdue: "Overdue",
  ignored: "Ignored",
};

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function isOverdue(dueDate?: number): boolean {
  if (!dueDate) return false;
  return dueDate < Date.now();
}

// UX-02: Dynamic label based on content type
function getOpenLabel(resourceType: string, templateType?: string | null): string {
  if (resourceType === "learningPath") return "Start Learning Path";
  // For articles, check the templateType
  if (templateType === "video") return "Watch Video";
  if (templateType === "podcast") return "Listen to Podcast";
  return "Read Article";
}

// UX-02: Dynamic icon based on content type
function getOpenIcon(resourceType: string, templateType?: string | null) {
  if (resourceType === "learningPath") return <GraduationCap className="h-3.5 w-3.5 mr-1.5" />;
  if (templateType === "video") return <Video className="h-3.5 w-3.5 mr-1.5" />;
  return <BookOpen className="h-3.5 w-3.5 mr-1.5" />;
}

// F-06: Check if completion is allowed
function canComplete(
  resourceType: string,
  engagementLevel: string | null,
  lpCompleted: boolean
): { allowed: boolean; reason: string } {
  if (resourceType === "article") {
    if (!engagementLevel || engagementLevel === "none") {
      return {
        allowed: false,
        reason: "Open and read the article first before completing this task.",
      };
    }
    return { allowed: true, reason: "" };
  }
  // Learning path
  if (!lpCompleted) {
    return {
      allowed: false,
      reason: "Complete all items in the learning path before completing this task.",
    };
  }
  return { allowed: true, reason: "" };
}

// F-05: Snooze duration options
const SNOOZE_OPTIONS = [
  { label: "3 days", ms: 3 * 24 * 60 * 60 * 1000 },
  { label: "7 days", ms: 7 * 24 * 60 * 60 * 1000 },
  { label: "14 days", ms: 14 * 24 * 60 * 60 * 1000 },
  { label: "30 days", ms: 30 * 24 * 60 * 60 * 1000 },
];

type EnrichedAssignment = {
  _id: Id<"assignments">;
  assignerName: string;
  resourceTitle: string;
  resourceType: string;
  resourceId: string;
  dueDate?: number;
  status: AssignmentStatus;
  notes?: string;
  createdAt: number;
  snoozedUntil?: number;
  templateType?: string | null;
  engagementLevel: string | null;
  lpCompleted: boolean;
};

function MyTasksPage() {
  const [statusFilter, setStatusFilter] = useState<string>("active");
  const [showIgnored, setShowIgnored] = useState(false);
  const [snoozeDialogId, setSnoozeDialogId] = useState<Id<"assignments"> | null>(null);

  const { toast } = useToast();
  const assignments = useQuery(api.assignments.getByUser);
  const updateStatus = useMutation(api.assignments.updateStatus);
  const snoozeMutation = useMutation(api.assignments.snooze);

  // Derive stats from assignments
  const stats = useMemo(() => {
    if (!assignments) return { total: 0, inProgress: 0, completed: 0, overdue: 0 };
    return {
      total: assignments.filter((a: { status: string }) => a.status !== "ignored").length,
      inProgress: assignments.filter((a: { status: string }) => a.status === "in_progress").length,
      completed: assignments.filter((a: { status: string }) => a.status === "completed").length,
      overdue: assignments.filter((a: { status: string }) => a.status === "overdue").length,
    };
  }, [assignments]);

  // Separate active, snoozed, and ignored
  const { activeTasks, snoozedTasks, ignoredTasks } = useMemo(() => {
    if (!assignments) return { activeTasks: [], snoozedTasks: [], ignoredTasks: [] };

    const now = Date.now();
    const active: EnrichedAssignment[] = [];
    const snoozed: EnrichedAssignment[] = [];
    const ignored: EnrichedAssignment[] = [];

    for (const a of assignments as EnrichedAssignment[]) {
      if (a.status === "ignored") {
        ignored.push(a);
      } else if (a.snoozedUntil && a.snoozedUntil > now) {
        snoozed.push(a);
      } else {
        active.push(a);
      }
    }

    return { activeTasks: active, snoozedTasks: snoozed, ignoredTasks: ignored };
  }, [assignments]);

  // Filter active tasks
  const filtered = useMemo(() => {
    if (statusFilter === "active") {
      return activeTasks.filter(
        (a) => a.status !== "completed"
      );
    }
    if (statusFilter === "all") return activeTasks;
    return activeTasks.filter((a) => a.status === statusFilter);
  }, [activeTasks, statusFilter]);

  async function handleUpdateStatus(id: Id<"assignments">, newStatus: "assigned" | "in_progress" | "completed" | "ignored") {
    try {
      await updateStatus({ id, newStatus });
      const labels: Record<string, string> = {
        in_progress: "Task started!",
        completed: "Task completed!",
        assigned: "Task reverted to assigned.",
        ignored: "Task ignored.",
      };
      toast({ description: labels[newStatus] ?? "Status updated." });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to update status";
      toast({ variant: "destructive", description: msg });
    }
  }

  async function handleSnooze(id: Id<"assignments">, durationMs: number) {
    try {
      await snoozeMutation({ id, snoozeDurationMs: durationMs });
      toast({ description: "Task snoozed." });
      setSnoozeDialogId(null);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to snooze";
      toast({ variant: "destructive", description: msg });
    }
  }

  function renderTaskCard(a: EnrichedAssignment, isSnoozed = false) {
    const resourceHref =
      a.resourceType === "article"
        ? `/articles/${a.resourceId}`
        : `/101s/${a.resourceId}`;
    const dueSoon =
      a.dueDate &&
      a.status !== "completed" &&
      isOverdue(a.dueDate);

    const completion = canComplete(a.resourceType, a.engagementLevel, a.lpCompleted);

    return (
      <Card key={a._id} className={`transition-shadow ${isSnoozed ? "opacity-60" : "hover:shadow-md"}`}>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row sm:items-start gap-4">
            {/* Content */}
            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <Link
                  to={resourceHref}
                  className="text-heading-sm text-clevr-dark-navy hover:text-clevr-medium-teal transition-colors truncate"
                >
                  {a.resourceTitle}
                </Link>
                <Badge variant="secondary" className="text-tiny flex items-center gap-1">
                  {a.resourceType === "article" ? (
                    <BookOpen className="h-3 w-3" />
                  ) : (
                    <GraduationCap className="h-3 w-3" />
                  )}
                  {a.resourceType === "article" ? "Article" : "Learning Path"}
                </Badge>
                <Badge className={`text-tiny ${STATUS_COLORS[a.status]}`}>
                  {STATUS_LABELS[a.status]}
                </Badge>
                {isSnoozed && a.snoozedUntil && (
                  <Badge variant="outline" className="text-tiny flex items-center gap-1 border-amber-300 text-amber-700">
                    <AlarmClock className="h-3 w-3" />
                    Snoozed until {formatDate(a.snoozedUntil)}
                  </Badge>
                )}
              </div>

              <div className="flex items-center gap-4 text-body-sm text-muted-foreground flex-wrap">
                <span>Assigned by {a.assignerName}</span>
                {a.dueDate && (
                  <span
                    className={`flex items-center gap-1 ${dueSoon ? "text-red-600 font-medium" : ""}`}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    Due {formatDate(a.dueDate)}
                  </span>
                )}
              </div>

              {a.notes && (
                <div className="flex items-start gap-1.5 text-body-sm text-muted-foreground bg-clevr-light-gray rounded-md px-3 py-2">
                  <MessageSquare className="h-3.5 w-3.5 mt-0.5 flex-shrink-0" />
                  <span>{a.notes}</span>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
              {/* UX-01 & UX-02: Consistent styling with dynamic label */}
              <Button variant="outline" size="sm" asChild>
                <Link to={resourceHref}>
                  {getOpenIcon(a.resourceType, a.templateType)}
                  {getOpenLabel(a.resourceType, a.templateType)}
                </Link>
              </Button>

              {a.status === "assigned" && (
                <Button
                  size="sm"
                  className="bg-clevr-deep-teal hover:bg-clevr-dark-navy"
                  onClick={() => handleUpdateStatus(a._id, "in_progress")}
                >
                  <PlayCircle className="h-3.5 w-3.5 mr-1.5" />
                  Start
                </Button>
              )}

              {/* B-04: Undo Start button for in_progress tasks */}
              {a.status === "in_progress" && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleUpdateStatus(a._id, "assigned")}
                  title="Revert to assigned"
                >
                  <Undo2 className="h-3.5 w-3.5 mr-1.5" />
                  Undo Start
                </Button>
              )}

              {/* F-06: Complete button with engagement gating */}
              {(a.status === "in_progress" || a.status === "overdue") && (
                <div className="relative group">
                  <Button
                    size="sm"
                    className={
                      completion.allowed
                        ? "bg-green-600 hover:bg-green-700"
                        : "bg-gray-300 text-gray-500 cursor-not-allowed hover:bg-gray-300"
                    }
                    disabled={!completion.allowed}
                    onClick={() => completion.allowed && handleUpdateStatus(a._id, "completed")}
                  >
                    <CheckCircle className="h-3.5 w-3.5 mr-1.5" />
                    Mark Done
                  </Button>
                  {/* F-06: Tooltip for disabled state */}
                  {!completion.allowed && (
                    <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 w-64 p-2 bg-gray-900 text-white text-xs rounded-md shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                      {completion.reason}
                      <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900" />
                    </div>
                  )}
                </div>
              )}

              {/* F-05: Snooze button for non-completed tasks */}
              {a.status !== "completed" && a.status !== "ignored" && !isSnoozed && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSnoozeDialogId(a._id)}
                  title="Snooze this task"
                >
                  <AlarmClock className="h-3.5 w-3.5 mr-1.5" />
                  Snooze
                </Button>
              )}

              {/* F-05: Ignore button for non-completed tasks */}
              {a.status !== "completed" && a.status !== "ignored" && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:text-gray-700"
                  onClick={() => handleUpdateStatus(a._id, "ignored")}
                  title="Ignore this task"
                >
                  <EyeOff className="h-3.5 w-3.5 mr-1.5" />
                  Ignore
                </Button>
              )}

              {/* Overdue: allow starting */}
              {a.status === "overdue" && (
                <Button
                  size="sm"
                  className="bg-clevr-deep-teal hover:bg-clevr-dark-navy"
                  onClick={() => handleUpdateStatus(a._id, "in_progress")}
                >
                  <PlayCircle className="h-3.5 w-3.5 mr-1.5" />
                  Start
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-heading-lg text-clevr-dark-navy flex items-center gap-2">
          <ClipboardCheck className="h-6 w-6 text-clevr-medium-teal" />
          My Tasks
        </h1>
        <p className="text-body-sm text-muted-foreground mt-1">
          Track your assigned articles and learning paths
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <ClipboardCheck className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-heading-lg text-clevr-dark-navy">{stats.total}</p>
                <p className="text-tiny text-muted-foreground">Total</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-yellow-100 flex items-center justify-center">
                <PlayCircle className="h-5 w-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-heading-lg text-clevr-dark-navy">{stats.inProgress}</p>
                <p className="text-tiny text-muted-foreground">In Progress</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-green-100 flex items-center justify-center">
                <CheckCircle className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-heading-lg text-clevr-dark-navy">{stats.completed}</p>
                <p className="text-tiny text-muted-foreground">Completed</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-red-100 flex items-center justify-center">
                <AlertTriangle className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <p className="text-heading-lg text-clevr-dark-navy">{stats.overdue}</p>
                <p className="text-tiny text-muted-foreground">Overdue</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Status Tabs */}
      <Tabs value={statusFilter} onValueChange={setStatusFilter}>
        <TabsList>
          <TabsTrigger value="active">Active</TabsTrigger>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="assigned">Assigned</TabsTrigger>
          <TabsTrigger value="in_progress">In Progress</TabsTrigger>
          <TabsTrigger value="completed">Completed</TabsTrigger>
          <TabsTrigger value="overdue">Overdue</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Active Task List */}
      {!assignments ? (
        <div className="py-12 text-center text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            {statusFilter === "active"
              ? "No active tasks. You're all caught up!"
              : statusFilter === "all"
                ? "No tasks assigned to you yet."
                : `No ${STATUS_LABELS[statusFilter as AssignmentStatus]?.toLowerCase() ?? statusFilter} tasks.`}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((a) => renderTaskCard(a as EnrichedAssignment))}
        </div>
      )}

      {/* F-05: Snoozed Tasks Section */}
      {snoozedTasks.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-heading-sm text-muted-foreground flex items-center gap-2">
            <AlarmClock className="h-4 w-4" />
            Snoozed ({snoozedTasks.length})
          </h3>
          {snoozedTasks.map((a) => renderTaskCard(a as EnrichedAssignment, true))}
        </div>
      )}

      {/* F-05: Ignored Tasks Collapsed Section */}
      {ignoredTasks.length > 0 && (
        <div className="space-y-3">
          <button
            onClick={() => setShowIgnored(!showIgnored)}
            className="flex items-center gap-2 text-heading-sm text-muted-foreground hover:text-clevr-dark-navy transition-colors"
          >
            {showIgnored ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
            <EyeOff className="h-4 w-4" />
            Ignored ({ignoredTasks.length})
          </button>
          {showIgnored && (
            <div className="space-y-3">
              {ignoredTasks.map((a) => {
                const aTyped = a as EnrichedAssignment;
                return (
                  <Card key={aTyped._id} className="opacity-60">
                    <CardContent className="pt-6">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-heading-sm text-muted-foreground truncate">
                              {aTyped.resourceTitle}
                            </span>
                            <Badge variant="secondary" className="text-tiny">
                              {aTyped.resourceType === "article" ? "Article" : "Learning Path"}
                            </Badge>
                            <Badge className="text-tiny bg-gray-100 text-gray-600">
                              Ignored
                            </Badge>
                          </div>
                          <p className="text-body-sm text-muted-foreground mt-1">
                            Assigned by {aTyped.assignerName}
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleUpdateStatus(aTyped._id, "assigned")}
                        >
                          <Undo2 className="h-3.5 w-3.5 mr-1.5" />
                          Restore
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* F-05: Snooze Dialog */}
      <Dialog open={!!snoozeDialogId} onOpenChange={(open) => !open && setSnoozeDialogId(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlarmClock className="h-5 w-5 text-clevr-medium-teal" />
              Snooze Task
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-body-sm text-muted-foreground">
              Choose how long to snooze this task. It will reappear after the snooze period.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {SNOOZE_OPTIONS.map((opt) => (
                <Button
                  key={opt.label}
                  variant="outline"
                  onClick={() => snoozeDialogId && handleSnooze(snoozeDialogId, opt.ms)}
                  className="justify-center"
                >
                  {opt.label}
                </Button>
              ))}
            </div>
            <Button
              variant="ghost"
              className="w-full"
              onClick={() => setSnoozeDialogId(null)}
            >
              Cancel
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
