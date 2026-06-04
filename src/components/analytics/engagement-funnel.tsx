"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  LabelList,
} from "recharts";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { CLEVR_COLORS } from "@/lib/constants";

interface EngagementFunnelProps {
  funnel: {
    clicked: number;
    partial: number;
    full: number;
    shared: number;
  };
}

const stageColors = [
  CLEVR_COLORS.coolGray,
  CLEVR_COLORS.warmTan,
  CLEVR_COLORS.tealBlue,
  CLEVR_COLORS.mediumTeal,
];

function conversionLabel(from: number, to: number): string {
  if (from === 0) return "—";
  return `${Math.round((to / from) * 100)}%`;
}

export function EngagementFunnel({ funnel }: EngagementFunnelProps) {
  const stages = [
    { name: "Clicked", value: funnel.clicked },
    { name: "Partial", value: funnel.partial },
    { name: "Full", value: funnel.full },
    { name: "Shared", value: funnel.shared },
  ];

  const total = funnel.clicked + funnel.partial + funnel.full + funnel.shared;

  if (total === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Engagement Funnel</CardTitle>
          <CardDescription>How your team progresses through engagement stages</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex h-[120px] items-center justify-center text-sm text-muted-foreground">
            No engagement data for this period.
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Engagement Funnel</CardTitle>
        <CardDescription>
          Clicked → Partial ({conversionLabel(funnel.clicked, funnel.partial)}) → Full ({conversionLabel(funnel.partial, funnel.full)}) → Shared ({conversionLabel(funnel.full, funnel.shared)})
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={100}>
          <BarChart
            data={stages}
            layout="vertical"
            margin={{ top: 0, right: 40, left: 0, bottom: 0 }}
          >
            <XAxis type="number" hide />
            <YAxis
              type="category"
              dataKey="name"
              width={60}
              tick={{ fontSize: 12, fill: "#555" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              formatter={(value) => [String(value), "Count"]}
              contentStyle={{ borderRadius: 8, fontSize: 12 }}
            />
            <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={16}>
              {stages.map((_, idx) => (
                <Cell key={idx} fill={stageColors[idx]} />
              ))}
              <LabelList dataKey="value" position="right" style={{ fontSize: 11, fill: "#666" }} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
