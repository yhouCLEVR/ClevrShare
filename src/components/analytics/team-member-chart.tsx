"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { CLEVR_COLORS } from "@/lib/constants";

interface Member {
  _id: string;
  name?: string;
  engagementScore: number;
}

interface TeamMemberChartProps {
  members: Member[];
}

function CustomTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-background px-3 py-2 shadow-md">
      <p className="text-xs font-medium text-muted-foreground">{payload[0].payload.name}</p>
      <p className="text-sm font-semibold">Score: {payload[0].value}</p>
    </div>
  );
}

export function TeamMemberChart({ members }: TeamMemberChartProps) {
  const sorted = [...members].sort((a, b) => b.engagementScore - a.engagementScore);
  const topCount = Math.max(1, Math.ceil(sorted.length / 3));
  const bottomStart = sorted.length - Math.max(1, Math.floor(sorted.length / 3));

  const chartData = sorted.map((m, idx) => ({
    name: (m.name ?? "Unknown").length > 15 ? (m.name ?? "Unknown").slice(0, 14) + "…" : (m.name ?? "Unknown"),
    fullName: m.name ?? "Unknown",
    score: m.engagementScore,
    color:
      idx < topCount
        ? CLEVR_COLORS.tealBlue
        : idx >= bottomStart
          ? CLEVR_COLORS.coralPink
          : CLEVR_COLORS.warmTan,
  }));

  if (chartData.length === 0) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="text-lg">Team Member Ranking</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex h-[260px] items-center justify-center text-sm text-muted-foreground">
            No team members to display.
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-lg">Team Member Ranking</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={Math.max(200, chartData.length * 40)}>
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 0, right: 20, left: 0, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f0f0f0" />
            <XAxis type="number" tick={{ fontSize: 11, fill: "#888" }} axisLine={false} tickLine={false} />
            <YAxis
              type="category"
              dataKey="name"
              width={110}
              tick={{ fontSize: 11, fill: "#555" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="score" radius={[0, 4, 4, 0]} barSize={20}>
              {chartData.map((entry, idx) => (
                <Cell key={idx} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
