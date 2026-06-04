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

interface DomainData {
  domainName: string;
  domainColor: string;
  count: number;
}

interface DomainBarChartProps {
  domainBreakdown: DomainData[];
  allDomains: { name: string; color: string }[];
}

function CustomTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-background px-3 py-2 shadow-md">
      <p className="text-xs font-medium text-muted-foreground">{payload[0].payload.fullName}</p>
      <p className="text-sm font-semibold">{payload[0].value} engagement{payload[0].value !== 1 ? "s" : ""}</p>
    </div>
  );
}

export function DomainBarChart({ domainBreakdown, allDomains }: DomainBarChartProps) {
  const chartData = domainBreakdown.map((d) => ({
    name: d.domainName.length > 18 ? d.domainName.slice(0, 17) + "…" : d.domainName,
    fullName: d.domainName,
    count: d.count,
    color: d.domainColor,
  }));

  const engagedDomains = new Set(domainBreakdown.map((d) => d.domainName));
  const missingDomains = allDomains.filter((d) => !engagedDomains.has(d.name));

  if (chartData.length === 0) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="text-lg">Domain Engagement</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex h-[260px] items-center justify-center text-sm text-muted-foreground">
            No domain engagement data for this period.
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-lg">Domain Engagement</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={Math.max(180, chartData.length * 36)}>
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
              width={130}
              tick={{ fontSize: 11, fill: "#555" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={20}>
              {chartData.map((entry, idx) => (
                <Cell key={idx} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>

        {missingDomains.length > 0 && (
          <div className="mt-4 rounded-lg bg-muted/50 p-3">
            <p className="text-xs font-medium text-muted-foreground mb-1">
              Knowledge Gaps — {engagedDomains.size} of {allDomains.length} domains covered
            </p>
            <p className="text-xs text-muted-foreground">
              Missing: {missingDomains.map((d) => d.name).join(", ")}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
