"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Flame, Award, BookOpen, CheckCircle, Clock, AlertTriangle } from "lucide-react";
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";
import { CLEVR_COLORS } from "@/lib/constants";

interface MemberSpotlightDialogProps {
  memberId: string | null;
  period: "week" | "month" | "allTime";
  onClose: () => void;
}

const engagementColors: Record<string, string> = {
  none: "#B1BEC4",
  clicked: "#9AABB5",
  partial: "#E8943A",
  full: "#2DA85F",
};

function getInitials(name: string | undefined): string {
  return (name ?? "?")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function MemberSpotlightDialog({
  memberId,
  period,
  onClose,
}: MemberSpotlightDialogProps) {
  const detail = useQuery(
    api.analytics.getTeamMemberDetail,
    memberId ? { memberId: memberId as Id<"users">, period } : "skip",
  );

  return (
    <Dialog open={!!memberId} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl w-[90vw] max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Member Spotlight</DialogTitle>
        </DialogHeader>

        {!detail ? (
          <div className="py-8 text-center text-sm text-muted-foreground">Loading...</div>
        ) : (
          <div className="space-y-5">
            {/* Header */}
            <div className="flex items-center gap-3">
              <Avatar className="h-14 w-14">
                {detail.member.avatarUrl && (
                  <AvatarImage src={detail.member.avatarUrl} />
                )}
                <AvatarFallback className="text-base">{getInitials(detail.member.name)}</AvatarFallback>
              </Avatar>
              <div>
                <p className="text-lg font-semibold">{detail.member.name ?? "Unknown"}</p>
                <p className="text-sm text-muted-foreground">{detail.member.email ?? ""}</p>
              </div>
              {detail.streak > 0 && (
                <span className="ml-auto inline-flex items-center gap-1.5 text-orange-500 font-medium text-base">
                  <Flame className="h-5 w-5" />
                  {detail.streak}-day streak
                </span>
              )}
            </div>

            {/* 2-column layout */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Left column */}
              <div className="space-y-5">
                {/* Engagement sparkline */}
                {detail.engagementTimeSeries.length > 1 && (
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-2">Engagement Trend</p>
                    <ResponsiveContainer width="100%" height={100}>
                      <AreaChart data={detail.engagementTimeSeries} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="sparkGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={CLEVR_COLORS.tealBlue} stopOpacity={0.3} />
                            <stop offset="95%" stopColor={CLEVR_COLORS.tealBlue} stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <XAxis dataKey="date" hide />
                        <Tooltip
                          contentStyle={{ borderRadius: 8, fontSize: 11 }}
                          formatter={(v) => [String(v), "Engagements"]}
                        />
                        <Area
                          type="monotone"
                          dataKey="count"
                          stroke={CLEVR_COLORS.tealBlue}
                          strokeWidth={1.5}
                          fill="url(#sparkGradient)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {/* Domain breakdown */}
                {detail.domainBreakdown.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-2">Domain Focus</p>
                    <div className="flex flex-wrap gap-2">
                      {detail.domainBreakdown.map((d) => (
                        <Badge
                          key={d.name}
                          variant="secondary"
                          className="text-xs py-1 px-2.5"
                          style={{ borderLeft: `3px solid ${d.color}` }}
                        >
                          {d.name} ({d.count})
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Badges */}
                {detail.badges.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-2">Badges Earned</p>
                    <div className="flex flex-wrap gap-2">
                      {detail.badges.map((b) => (
                        <div
                          key={b.badgeId}
                          className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs"
                        >
                          <Award className="h-3.5 w-3.5 text-amber-500" />
                          {b.label}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Right column */}
              <div className="space-y-5">
                {/* Recent activity */}
                {detail.recentActivity.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-2">Recent Activity</p>
                    <div className="space-y-2.5 max-h-[240px] overflow-y-auto pr-1">
                      {detail.recentActivity.map((a, i) => (
                        <div key={i} className="flex items-start gap-2.5 text-sm">
                          <div
                            className="mt-1.5 h-2.5 w-2.5 rounded-full flex-shrink-0"
                            style={{ backgroundColor: engagementColors[a.engagementLevel] ?? "#B1BEC4" }}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium">{a.title}</p>
                            <p className="text-xs text-muted-foreground">
                              {a.domain} · {new Date(a.date).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Assignment stats — full width bottom row */}
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-2">Assignments</p>
              <div className="grid grid-cols-4 gap-3">
                {[
                  { label: "Total", value: detail.assignments.total, icon: BookOpen, color: CLEVR_COLORS.slateBlue },
                  { label: "Completed", value: detail.assignments.completed, icon: CheckCircle, color: "#2DA85F" },
                  { label: "In Progress", value: detail.assignments.inProgress, icon: Clock, color: CLEVR_COLORS.warmTan },
                  { label: "Overdue", value: detail.assignments.overdue, icon: AlertTriangle, color: CLEVR_COLORS.coralPink },
                ].map((stat) => {
                  const Icon = stat.icon;
                  return (
                    <div key={stat.label} className="rounded-lg bg-muted/50 p-3 text-center">
                      <Icon className="h-4 w-4 mx-auto mb-1.5" style={{ color: stat.color }} />
                      <p className="text-xl font-bold">{stat.value}</p>
                      <p className="text-xs text-muted-foreground">{stat.label}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
