"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { CLEVR_COLORS } from "@/lib/constants";

interface TimeSeriesPoint {
  date: string;
  engagements: number;
  avgLevel: number;
}

interface EngagementTimelineChartProps {
  data: TimeSeriesPoint[];
  period: string;
}

function formatDateLabel(date: string, period: string): string {
  if (period === "week") {
    // YYYY-MM-DD -> Mon DD
    const d = new Date(date + "T00:00:00");
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }
  if (period === "month") {
    // YYYY-Www -> Week N
    const weekNum = date.split("-W")[1];
    return `Week ${parseInt(weekNum)}`;
  }
  // allTime: YYYY-MM -> Mon YYYY
  const [year, month] = date.split("-");
  const d = new Date(parseInt(year), parseInt(month) - 1);
  return d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
}

function CustomTooltip({ active, payload, label, period }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-background px-3 py-2 shadow-md">
      <p className="text-xs font-medium text-muted-foreground mb-1">
        {formatDateLabel(label, period)}
      </p>
      <p className="text-sm font-semibold">
        {payload[0].value} engagement{payload[0].value !== 1 ? "s" : ""}
      </p>
    </div>
  );
}

export function EngagementTimelineChart({ data, period }: EngagementTimelineChartProps) {
  if (data.length === 0) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="text-lg">Engagement Over Time</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex h-[260px] items-center justify-center text-sm text-muted-foreground">
            No engagement data for this period.
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-lg">Engagement Over Time</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={260}>
          <AreaChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="engagementGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={CLEVR_COLORS.tealBlue} stopOpacity={0.3} />
                <stop offset="95%" stopColor={CLEVR_COLORS.tealBlue} stopOpacity={0.05} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis
              dataKey="date"
              tickFormatter={(d: string) => formatDateLabel(d, period)}
              tick={{ fontSize: 11, fill: "#888" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11, fill: "#888" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip period={period} />} />
            <Area
              type="monotone"
              dataKey="engagements"
              stroke={CLEVR_COLORS.tealBlue}
              strokeWidth={2}
              fill="url(#engagementGradient)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
