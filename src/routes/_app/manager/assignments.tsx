import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ClipboardList,
  Plus,
  CheckCircle,
  AlertTriangle,
  Users,
  TrendingUp,
  BookCheck,
  Search,
  BookOpen,
  GraduationCap,
  Clock,
  AlertCircle,
} from "lucide-react";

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

export const Route = createFileRoute("/_app/manager/assignments")({ component: ManagerAssignmentsPage });

function ManagerAssignmentsPage() {
  const [showCreate, setShowCreate] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Data
  const dashboard = useQuery(api.assignments.getCompletionDashboard);
  const assignments = useQuery(api.assignments.list, {});
  const allUsers = useQuery(api.users.getAllUsers);
  const user = useQuery(api.users.getCurrentUser);

  // Filtered assignments
  const filteredAssignments = useMemo(() => {
    if (!assignments) return [];
    if (statusFilter === "all") return assignments;
    return assignments.filter(
      (a: { status: string }) => a.status === statusFilter
    );
  }, [assignments, statusFilter]);

  // Team members (same teamId as manager)
  const teamMembers = useMemo(() => {
    if (!allUsers || !user?.teamId) return [];
    return allUsers.filter(
      (u: { _id: string; teamId?: string }) =>
        u.teamId === user.teamId && u._id !== user._id
    );
  }, [allUsers, user]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-heading-lg text-clevr-dark-navy flex items-center gap-2">
            <ClipboardList className="h-6 w-6 text-clevr-medium-teal" />
            Assignments
          </h1>
          <p className="text-body-sm text-muted-foreground mt-1">
            Create and track learning assignments for your team
          </p>
        </div>
        <Button
          onClick={() => setShowCreate(true)}
          className="bg-clevr-deep-teal hover:bg-clevr-dark-navy"
        >
          <Plus className="h-4 w-4 mr-2" />
          Create Assignment
        </Button>
      </div>

      {/* Stats Cards */}
      {dashboard && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center">
                  <ClipboardList className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-heading-lg text-clevr-dark-navy">
                    {dashboard.total}
                  </p>
                  <p className="text-tiny text-muted-foreground">Total</p>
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
                  <p className="text-heading-lg text-clevr-dark-navy">
                    {dashboard.completed}
                  </p>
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
                  <p className="text-heading-lg text-clevr-dark-navy">
                    {dashboard.overdue}
                  </p>
                  <p className="text-tiny text-muted-foreground">Overdue</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-clevr-light-gray flex items-center justify-center">
                  <TrendingUp className="h-5 w-5 text-clevr-medium-teal" />
                </div>
                <div>
                  <p className="text-heading-lg text-clevr-dark-navy">
                    {dashboard.completionRate}%
                  </p>
                  <p className="text-tiny text-muted-foreground">
                    Completion Rate
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Status Tabs */}
      <Tabs value={statusFilter} onValueChange={setStatusFilter}>
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="assigned">Assigned</TabsTrigger>
          <TabsTrigger value="in_progress">In Progress</TabsTrigger>
          <TabsTrigger value="completed">Completed</TabsTrigger>
          <TabsTrigger value="overdue">Overdue</TabsTrigger>
          <TabsTrigger value="ignored">Ignored</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Assignments Table */}
      <Card>
        <CardContent className="pt-6">
          {!assignments ? (
            <div className="py-8 text-center text-muted-foreground">
              Loading...
            </div>
          ) : filteredAssignments.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              No assignments found.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Resource</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Read</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAssignments.map(
                  (a: {
                    _id: string;
                    assigneeName: string;
                    resourceTitle: string;
                    resourceType: string;
                    dueDate?: number;
                    status: AssignmentStatus;
                    createdAt: number;
                    notes?: string;
                    markedAsRead?: boolean;
                  }) => (
                    <TableRow key={a._id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4 text-muted-foreground" />
                          {a.assigneeName}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="max-w-[200px] truncate block">
                          {a.resourceTitle}
                        </span>
                        {a.notes && (
                          <span className="text-tiny text-muted-foreground block mt-0.5">
                            {a.notes}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="text-tiny">
                          {a.resourceType === "article"
                            ? "Article"
                            : "Learning Path"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {a.dueDate ? formatDate(a.dueDate) : "--"}
                      </TableCell>
                      <TableCell>
                        {a.resourceType === "article" ? (
                          a.markedAsRead ? (
                            <span title="Marked as read">
                              <BookCheck className="h-4 w-4 text-green-600" />
                            </span>
                          ) : (
                            <span className="text-tiny text-muted-foreground">--</span>
                          )
                        ) : (
                          <span className="text-tiny text-muted-foreground">N/A</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge className={`text-tiny ${STATUS_COLORS[a.status]}`}>
                          {STATUS_LABELS[a.status]}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-body-sm">
                        {formatDate(a.createdAt)}
                      </TableCell>
                    </TableRow>
                  )
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Per-Employee Breakdown */}
      {dashboard && dashboard.perEmployee.length > 0 && (
        <Card>
          <CardContent className="pt-6">
            <h3 className="text-heading-sm text-clevr-dark-navy mb-4">
              Per-Employee Breakdown
            </h3>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Total Assigned</TableHead>
                  <TableHead>Completed</TableHead>
                  <TableHead>Completion Rate</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dashboard.perEmployee.map(
                  (e: { name: string; total: number; completed: number }) => (
                    <TableRow key={e.name}>
                      <TableCell className="font-medium">{e.name}</TableCell>
                      <TableCell>{e.total}</TableCell>
                      <TableCell>{e.completed}</TableCell>
                      <TableCell>
                        {e.total > 0
                          ? Math.round((e.completed / e.total) * 100)
                          : 0}
                        %
                      </TableCell>
                    </TableRow>
                  )
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Create Dialog */}
      <CreateAssignmentDialog
        open={showCreate}
        onClose={() => setShowCreate(false)}
        teamMembers={teamMembers}
      />
    </div>
  );
}

// B-09: Enhanced assignment creation dialog with browsable resource picker
// F-04: Shows completion percentage when assigning learning paths
function CreateAssignmentDialog({
  open,
  onClose,
  teamMembers,
}: {
  open: boolean;
  onClose: () => void;
  teamMembers: { _id: string; name?: string; email?: string }[];
}) {
  const [assignedTo, setAssignedTo] = useState("");
  const [resourceType, setResourceType] = useState<"article" | "learningPath">(
    "article"
  );
  const [searchText, setSearchText] = useState("");
  const [domainFilter, setDomainFilter] = useState<string>("all");
  const [selectedResourceId, setSelectedResourceId] = useState("");
  const [selectedResourceTitle, setSelectedResourceTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const createAssignment = useMutation(api.assignments.create);

  // B-09: Browsable lists of articles and learning paths
  const domains = useQuery(api.domains.list);

  const browsableArticles = useQuery(
    api.assignments.listAssignableArticles,
    resourceType === "article"
      ? {
          domainId: domainFilter !== "all" ? (domainFilter as Id<"domains">) : undefined,
          searchText: searchText.length >= 2 ? searchText : undefined,
        }
      : "skip"
  );

  const browsableLPs = useQuery(
    api.assignments.listAssignableLearningPaths,
    resourceType === "learningPath"
      ? {
          domainId: domainFilter !== "all" ? (domainFilter as Id<"domains">) : undefined,
          searchText: searchText.length >= 2 ? searchText : undefined,
        }
      : "skip"
  );

  // F-04: Get completion percentage when a user + learning path is selected
  const lpCompletion = useQuery(
    api.assignments.getUserLpCompletion,
    resourceType === "learningPath" && assignedTo && selectedResourceId
      ? {
          userId: assignedTo as Id<"users">,
          pathId: selectedResourceId as Id<"learningPaths">,
        }
      : "skip"
  );

  const browseResults = resourceType === "article" ? browsableArticles : browsableLPs;

  async function handleSubmit() {
    if (!assignedTo || !selectedResourceId) return;
    setSubmitting(true);
    try {
      await createAssignment({
        assignedTo: assignedTo as Id<"users">,
        resourceType,
        resourceId: selectedResourceId,
        ...(dueDate
          ? { dueDate: new Date(dueDate).getTime() }
          : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      });
      onClose();
      // Reset form
      setAssignedTo("");
      setSearchText("");
      setDomainFilter("all");
      setSelectedResourceId("");
      setSelectedResourceTitle("");
      setDueDate("");
      setNotes("");
    } finally {
      setSubmitting(false);
    }
  }

  function resetResource() {
    setSelectedResourceId("");
    setSelectedResourceTitle("");
    setSearchText("");
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Assignment</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {/* Employee selector */}
          <div className="space-y-2">
            <Label>Assign To</Label>
            <Select value={assignedTo} onValueChange={setAssignedTo}>
              <SelectTrigger>
                <SelectValue placeholder="Select team member" />
              </SelectTrigger>
              <SelectContent>
                {teamMembers.map((m) => (
                  <SelectItem key={m._id} value={m._id}>
                    {m.name ?? m.email ?? "Unknown"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {teamMembers.length === 0 && (
              <p className="text-tiny text-muted-foreground">
                No team members found. Ensure your team is set up.
              </p>
            )}
          </div>

          {/* Resource type */}
          <div className="space-y-2">
            <Label>Resource Type</Label>
            <div className="flex gap-2">
              <Button
                type="button"
                variant={resourceType === "article" ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  setResourceType("article");
                  resetResource();
                  setDomainFilter("all");
                }}
                className={
                  resourceType === "article"
                    ? "bg-clevr-deep-teal hover:bg-clevr-dark-navy"
                    : ""
                }
              >
                <BookOpen className="h-3.5 w-3.5 mr-1.5" />
                Article
              </Button>
              <Button
                type="button"
                variant={
                  resourceType === "learningPath" ? "default" : "outline"
                }
                size="sm"
                onClick={() => {
                  setResourceType("learningPath");
                  resetResource();
                  setDomainFilter("all");
                }}
                className={
                  resourceType === "learningPath"
                    ? "bg-clevr-deep-teal hover:bg-clevr-dark-navy"
                    : ""
                }
              >
                <GraduationCap className="h-3.5 w-3.5 mr-1.5" />
                Learning Path
              </Button>
            </div>
          </div>

          {/* B-09: Resource picker with search + domain filter + browse */}
          <div className="space-y-2">
            <Label>
              Select{" "}
              {resourceType === "article" ? "Article" : "Learning Path"}
            </Label>
            {selectedResourceId ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2 p-2 bg-clevr-light-gray rounded-md">
                  <span className="flex-1 text-body-sm text-clevr-dark-navy truncate">
                    {selectedResourceTitle}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={resetResource}
                  >
                    Change
                  </Button>
                </div>

                {/* F-04: Show completion percentage for learning paths */}
                {resourceType === "learningPath" && assignedTo && lpCompletion && (
                  <div className="p-3 rounded-md border space-y-2">
                    <div className="flex items-center justify-between text-body-sm">
                      <span className="text-muted-foreground">Employee progress:</span>
                      <span className="font-medium text-clevr-dark-navy">
                        {lpCompletion.completedItems}/{lpCompletion.totalItems} items ({lpCompletion.completionPercent}%)
                      </span>
                    </div>
                    <Progress value={lpCompletion.completionPercent} className="h-2" />
                    {lpCompletion.completionPercent === 100 && (
                      <div className="flex items-center gap-2 p-2 bg-yellow-50 border border-yellow-200 rounded-md">
                        <AlertCircle className="h-4 w-4 text-yellow-600 flex-shrink-0" />
                        <p className="text-tiny text-yellow-800">
                          This employee has already completed 100% of this learning path.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {/* Domain filter */}
                <div className="flex gap-2">
                  <Select value={domainFilter} onValueChange={setDomainFilter}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="All Domains" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Domains</SelectItem>
                      {domains?.map((d: { _id: string; name: string }) => (
                        <SelectItem key={d._id} value={d._id}>
                          {d.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder={`Search ${resourceType === "article" ? "articles" : "learning paths"}...`}
                      value={searchText}
                      onChange={(e) => setSearchText(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </div>

                {/* Browse results */}
                <div className="border rounded-md max-h-48 overflow-y-auto">
                  {!browseResults ? (
                    <div className="p-4 text-center text-tiny text-muted-foreground">
                      Loading...
                    </div>
                  ) : browseResults.length === 0 ? (
                    <div className="p-4 text-center text-tiny text-muted-foreground">
                      No {resourceType === "article" ? "articles" : "learning paths"} found.
                    </div>
                  ) : (
                    browseResults.map(
                      (r: {
                        _id: string;
                        title?: string;
                        name?: string;
                        domainName?: string;
                        difficulty?: string;
                        templateType?: string;
                        estimatedReadTime?: number;
                        estimatedDuration?: number;
                        itemCount?: number;
                      }) => (
                        <button
                          key={r._id}
                          type="button"
                          className="w-full text-left px-3 py-2.5 hover:bg-clevr-light-gray transition-colors border-b last:border-b-0"
                          onClick={() => {
                            setSelectedResourceId(r._id);
                            setSelectedResourceTitle(
                              r.title ?? r.name ?? "Unknown"
                            );
                            setSearchText("");
                          }}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-body-sm font-medium text-clevr-dark-navy truncate">
                              {r.title ?? r.name}
                            </span>
                            <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                              {r.domainName && (
                                <Badge variant="outline" className="text-tiny">
                                  {r.domainName}
                                </Badge>
                              )}
                              {r.difficulty && (
                                <Badge variant="secondary" className="text-tiny">
                                  {r.difficulty}
                                </Badge>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-3 mt-0.5 text-tiny text-muted-foreground">
                            {r.estimatedReadTime && (
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {r.estimatedReadTime} min
                              </span>
                            )}
                            {r.estimatedDuration && (
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {r.estimatedDuration} min
                              </span>
                            )}
                            {r.itemCount !== undefined && (
                              <span>{r.itemCount} items</span>
                            )}
                            {r.templateType && (
                              <span>{r.templateType}</span>
                            )}
                          </div>
                        </button>
                      )
                    )
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Due date */}
          <div className="space-y-2">
            <Label>Due Date (optional)</Label>
            <Input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label>Notes (optional)</Label>
            <Textarea
              placeholder="Add notes for the employee..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>

          {/* Submit */}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!assignedTo || !selectedResourceId || submitting}
              className="bg-clevr-deep-teal hover:bg-clevr-dark-navy"
            >
              {submitting ? "Creating..." : "Create Assignment"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
