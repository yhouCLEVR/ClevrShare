import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import { MessageSquare, CheckCircle2, Eye } from "lucide-react";

export const Route = createFileRoute("/_app/admin/feedback")({ component: AdminFeedbackPage });

type FeedbackItem = {
  _id: Id<"feedbackItems">;
  userId: Id<"users">;
  category: "bug" | "suggestion" | "question";
  description: string;
  page?: string;
  status: "new" | "reviewed" | "resolved";
  createdAt: number;
  userName: string;
};

const CATEGORY_COLORS: Record<string, string> = {
  bug: "bg-red-100 text-red-700",
  suggestion: "bg-blue-100 text-blue-700",
  question: "bg-purple-100 text-purple-700",
};

const STATUS_COLORS: Record<string, string> = {
  new: "bg-orange-100 text-orange-700",
  reviewed: "bg-blue-100 text-blue-700",
  resolved: "bg-green-100 text-green-700",
};

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function AdminFeedbackPage() {
  const user = useQuery(api.users.getCurrentUser);
  const feedback = useQuery(api.feedback.list, {}) as FeedbackItem[] | undefined;
  const updateStatusMut = useMutation(api.feedback.updateStatus);
  const { toast } = useToast();
  const [filter, setFilter] = useState("new");

  if (user === undefined) {
    return <div className="p-8 text-center text-muted-foreground">Loading...</div>;
  }

  if (!user || !(user.roles ?? []).includes("admin")) {
    return (
      <div className="p-8 text-center">
        <h1 className="text-2xl font-bold text-destructive">Access Denied</h1>
        <p className="mt-2 text-muted-foreground">Admin privileges required.</p>
      </div>
    );
  }

  const allItems: FeedbackItem[] = feedback ?? [];
  const filtered = filter === "all"
    ? allItems
    : allItems.filter((f: FeedbackItem) => f.status === filter);

  const handleStatus = async (id: Id<"feedbackItems">, status: "new" | "reviewed" | "resolved") => {
    try {
      await updateStatusMut({ id, status });
      toast({ title: `Feedback marked as ${status}` });
    } catch (e) {
      toast({ title: "Error", description: String(e), variant: "destructive" });
    }
  };

  const counts = {
    new: allItems.filter((f: FeedbackItem) => f.status === "new").length,
    reviewed: allItems.filter((f: FeedbackItem) => f.status === "reviewed").length,
    resolved: allItems.filter((f: FeedbackItem) => f.status === "resolved").length,
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-heading-xl text-clevr-dark-navy">User Feedback</h1>
        <p className="text-body text-muted-foreground mt-1">
          Review feedback submitted by users across the platform.
        </p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">New</CardTitle>
            <MessageSquare className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{counts.new}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Reviewed</CardTitle>
            <Eye className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{counts.reviewed}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Resolved</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{counts.resolved}</div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={filter} onValueChange={setFilter}>
        <TabsList>
          <TabsTrigger value="new">New ({counts.new})</TabsTrigger>
          <TabsTrigger value="reviewed">Reviewed</TabsTrigger>
          <TabsTrigger value="resolved">Resolved</TabsTrigger>
          <TabsTrigger value="all">All</TabsTrigger>
        </TabsList>

        <TabsContent value={filter} className="mt-4 space-y-3">
          {filtered.map((item: FeedbackItem) => (
            <Card key={item._id}>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={CATEGORY_COLORS[item.category] ?? ""}>
                      {item.category}
                    </Badge>
                    <Badge variant="outline" className={STATUS_COLORS[item.status] ?? ""}>
                      {item.status}
                    </Badge>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {formatDate(item.createdAt)}
                  </span>
                </div>
                <p className="text-sm whitespace-pre-wrap">{item.description}</p>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>By: {item.userName}</span>
                  {item.page && <span>Page: {item.page}</span>}
                </div>
                {item.status !== "resolved" && (
                  <div className="flex gap-2">
                    {item.status === "new" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleStatus(item._id, "reviewed")}
                      >
                        Mark Reviewed
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleStatus(item._id, "resolved")}
                    >
                      Mark Resolved
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
          {filtered.length === 0 && (
            <p className="text-center text-muted-foreground py-8">No feedback items found.</p>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
