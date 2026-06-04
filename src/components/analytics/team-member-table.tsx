"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { Flame } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface Member {
  _id: string;
  name?: string;
  avatarUrl: string | null;
  articlesEngaged: number;
  readingTime: number;
  streak: number;
  topDomain: string;
  engagementScore: number;
  engagementLevelBreakdown: {
    clicked: number;
    partial: number;
    full: number;
  };
}

interface TeamMemberTableProps {
  members: Member[];
  onMemberClick?: (memberId: string) => void;
}

function engagementPercent(breakdown: Member["engagementLevelBreakdown"], total: number): number {
  if (total === 0) return 0;
  // Map engagement to 0-100: clicked=33%, partial=66%, full=100%
  const weightedScore =
    breakdown.clicked * 33 + breakdown.partial * 66 + breakdown.full * 100;
  return Math.min(100, Math.round(weightedScore / total));
}

function getInitials(name: string | undefined): string {
  return (name ?? "?")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function TeamMemberTable({ members, onMemberClick }: TeamMemberTableProps) {
  if (members.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Team Members</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-center text-muted-foreground py-8">
            No team members found. Ensure your team is set up in the admin panel.
          </p>
        </CardContent>
      </Card>
    );
  }

  const sorted = [...members].sort((a, b) => b.engagementScore - a.engagementScore);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Team Members</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Member</TableHead>
              <TableHead className="text-right">Articles</TableHead>
              <TableHead className="text-right">Score</TableHead>
              <TableHead className="w-[120px]">Engagement</TableHead>
              <TableHead className="text-right">Streak</TableHead>
              <TableHead>Top Domain</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sorted.map((member) => {
              const pct = engagementPercent(
                member.engagementLevelBreakdown,
                member.articlesEngaged,
              );
              return (
                <TableRow
                  key={member._id}
                  className={onMemberClick ? "cursor-pointer hover:bg-muted/50" : ""}
                  onClick={() => onMemberClick?.(member._id)}
                >
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Avatar className="h-7 w-7">
                        {member.avatarUrl && <AvatarImage src={member.avatarUrl} />}
                        <AvatarFallback className="text-[10px]">
                          {getInitials(member.name)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="font-medium text-sm">{member.name ?? "Unknown"}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">{member.articlesEngaged}</TableCell>
                  <TableCell className="text-right font-medium">{member.engagementScore}</TableCell>
                  <TableCell>
                    <Progress value={pct} className="h-2" />
                  </TableCell>
                  <TableCell className="text-right">
                    {member.streak > 0 ? (
                      <span className="inline-flex items-center gap-1 text-orange-500">
                        <Flame className="h-3.5 w-3.5" />
                        {member.streak}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">0</span>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">{member.topDomain}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
