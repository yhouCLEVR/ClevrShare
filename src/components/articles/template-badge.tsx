"use client";

import { cn } from "@/lib/utils";
import { TEMPLATES, type TemplateType } from "@/lib/constants";

// Map legacy template types to their new equivalents
const LEGACY_TYPE_MAP: Record<string, TemplateType> = {
  deepDive: "article",
  externalLink: "article",
  blog: "article",
};

interface TemplateBadgeProps {
  templateType: string;
  className?: string;
}

export function TemplateBadge({ templateType, className }: TemplateBadgeProps) {
  const resolvedType = LEGACY_TYPE_MAP[templateType] ?? templateType;
  const template = TEMPLATES[resolvedType as TemplateType];

  if (!template) return null;

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        className
      )}
      style={{ backgroundColor: `${template.color}18`, color: template.color }}
    >
      {template.label}
    </span>
  );
}
