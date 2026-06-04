import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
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
import { StreakIndicator } from "@/components/gamification/streak-indicator";
import {
  Trophy,
  Medal,
  User,
  BookOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Period = "week" | "month" | "all";
type Scope = "company" | "team";

const MEDAL_COLORS = ["text-yellow-500", "text-gray-400", "text-amber-700"];

function LeaderboardSkeleton() {
  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-pulse">
      <div className="h-10 w-64 bg-clevr-light-gray rounded" />
      <div className="h-12 w-96 bg-clevr-light-gray rounded" />
      <div className="space-y-3">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-14 bg-clevr-light-gray rounded" />
        ))}
      </div>
    </div>
  );
}

interface LeaderboardEntry {
  userId: string;
  name: string;
  score: number;
  streakCount: number;
  engagementCount: number;
}

export const Route = createFileRoute("/_app/leaderboard")({ component: LeaderboardPage });

function LeaderboardPage() {
  const user = useQuery(api.users.getCurrentUser);
  const domains = useQuery((api as any).domains.list);
  const [scope, setScope] = useState<Scope>("company");
  const [period, setPeriod] = useState<Period>("week");
  const [domainFilter, setDomainFilter] = useState<string>("all");

  const effectivePeriod = period === "all" ? "allTime" : period;
  const effectiveScope = scope === "team" && !user?.teamId ? "company" : scope;

  const leaderboard = useQuery(
    api.gamification.getLeaderboard,
    user
      ? {
          period: effectivePeriod as "week" | "month" | "allTime",
          scope: effectiveScope as "company" | "team",
          ...(effectiveScope === "team" && user.teamId ? { teamId: user.teamId } : {}),
          ...(domainFilter !== "all" ? { domainId: domainFilter as any } : {}),
          limit: 50,
        }
      : "skip"
  );

  if (user === undefined) return <LeaderboardSkeleton />;

  if (user === null) {
    return (
      <div className="max-w-4xl mx-auto text-center py-16">
        <p className="text-body text-muted-foreground">
          Please sign in to view the leaderboard.
        </p>
      </div>
    );
  }

  const entries: LeaderboardEntry[] =
    leaderboard && Array.isArray(leaderboard) ? leaderboard : [];

  const periodLabels: Record<Period, string> = {
    week: "This Week",
    month: "This Month",
    all: "All Time",
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-heading-xl text-clevr-dark-navy flex items-center gap-2">
            <Trophy className="h-7 w-7 text-clevr-medium-teal" />
            Leaderboard
          </h1>
          <p className="text-body text-muted-foreground mt-1">
            See how you rank among your peers.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Period */}
        <Select
          value={period}
          onValueChange={(v) => setPeriod(v as Period)}
        >
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="week">This Week</SelectItem>
            <SelectItem value="month">This Month</SelectItem>
            <SelectItem value="all">All Time</SelectItem>
          </SelectContent>
        </Select>

        {/* Domain filter */}
        <Select
          value={domainFilter}
          onValueChange={setDomainFilter}
        >
          <SelectTrigger className="w-48">
            <SelectValue placeholder="All Domains" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Domains</SelectItem>
            {domains &&
              Array.isArray(domains) &&
              domains.map((d: { _id: string; name: string }) => (
                <SelectItem key={d._id} value={d._id}>
                  {d.name}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
      </div>

      {/* Scope Tabs */}
      <Tabs
        value={scope}
        onValueChange={(v) => setScope(v as Scope)}
      >
        <TabsList>
          <TabsTrigger value="company">Company</TabsTrigger>
          <TabsTrigger value="team">Team</TabsTrigger>
        </TabsList>

        <TabsContent value="company">
          <LeaderboardTable
            entries={entries}
            currentUserId={user._id}
          />
        </TabsContent>

        <TabsContent value="team">
          <LeaderboardTable
            entries={entries}
            currentUserId={user._id}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function LeaderboardTable({
  entries,
  currentUserId,
}: {
  entries: LeaderboardEntry[];
  currentUserId: string;
}) {
  if (entries.length === 0) {
    return (
      <Card className="mt-4">
        <CardContent className="py-12 text-center">
          <Trophy className="h-10 w-10 text-clevr-cool-gray mx-auto mb-3" />
          <p className="text-body text-clevr-dark-navy font-medium">
            No leaderboard data yet
          </p>
          <p className="text-body-sm text-muted-foreground mt-1">
            Start reading and engaging with articles to appear here.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mt-4">
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16 text-center">Rank</TableHead>
              <TableHead>User</TableHead>
              <TableHead className="text-center">Score</TableHead>
              <TableHead className="text-center">Streak</TableHead>
              <TableHead className="text-center">Articles</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.map((entry: LeaderboardEntry, idx: number) => {
              const rank = idx + 1;
              const isCurrentUser = entry.userId === currentUserId;
              const isTopThree = rank <= 3;
              return (
                <TableRow
                  key={entry.userId}
                  className={cn(
                    isCurrentUser &&
                      "bg-clevr-teal-blue/10 border-l-2 border-l-clevr-teal-blue"
                  )}
                >
                  <TableCell className="text-center">
                    {isTopThree ? (
                      <Medal
                        className={cn(
                          "h-5 w-5 mx-auto",
                          MEDAL_COLORS[rank - 1]
                        )}
                      />
                    ) : (
                      <span className="text-body-sm text-muted-foreground font-medium">
                        #{rank}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <div className="h-8 w-8 rounded-full bg-clevr-light-gray flex items-center justify-center flex-shrink-0 overflow-hidden">
                        <User className="h-4 w-4 text-clevr-cool-gray" />
                      </div>
                      <span
                        className={cn(
                          "text-body-sm",
                          isCurrentUser
                            ? "font-semibold text-clevr-dark-navy"
                            : "text-clevr-dark-navy"
                        )}
                      >
                        {entry.name}
                        {isCurrentUser && (
                          <span className="ml-1.5 text-tiny text-clevr-medium-teal">
                            (you)
                          </span>
                        )}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className="font-semibold text-body-sm text-clevr-dark-navy">
                      {entry.score}
                    </span>
                  </TableCell>
                  <TableCell className="text-center">
                    <StreakIndicator count={entry.streakCount} />
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-1">
                      <BookOpen className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-body-sm">{entry.engagementCount}</span>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
