"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { GUIDES, GuideInfo } from "@/lib/docs";
import { cn } from "@/lib/utils";
import {
  BookOpen,
  PenTool,
  BarChart3,
  Settings,
} from "lucide-react";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  BookOpen,
  PenTool,
  BarChart3,
  Settings,
};

/** Convert heading text to a slug matching standard markdown anchor format */
function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();
}

/** Extract TOC entries from markdown content */
function extractToc(content: string): { level: number; text: string; slug: string }[] {
  const headingRegex = /^(#{1,3})\s+(.+)$/gm;
  const entries: { level: number; text: string; slug: string }[] = [];
  let match;
  while ((match = headingRegex.exec(content)) !== null) {
    const level = match[1].length;
    const text = match[2].trim();
    // Skip the main title (h1) and TOC heading
    if (level === 1) continue;
    if (text.toLowerCase() === "table of contents") continue;
    entries.push({ level, text, slug: slugify(text) });
  }
  return entries;
}

/** Extract text content from children for slugification */
function getTextFromChildren(children: React.ReactNode): string {
  if (typeof children === "string") return children;
  if (Array.isArray(children)) return children.map((c) => (typeof c === "string" ? c : "")).join("");
  return "";
}

/** Custom heading components that add id attributes for anchor linking */
function H1({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h1 id={slugify(getTextFromChildren(children))} className="scroll-mt-24" {...props}>{children}</h1>;
}
function H2({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h2 id={slugify(getTextFromChildren(children))} className="scroll-mt-24" {...props}>{children}</h2>;
}
function H3({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h3 id={slugify(getTextFromChildren(children))} className="scroll-mt-24" {...props}>{children}</h3>;
}
function H4({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h4 id={slugify(getTextFromChildren(children))} className="scroll-mt-24" {...props}>{children}</h4>;
}
function H5({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h5 id={slugify(getTextFromChildren(children))} className="scroll-mt-24" {...props}>{children}</h5>;
}
function H6({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h6 id={slugify(getTextFromChildren(children))} className="scroll-mt-24" {...props}>{children}</h6>;
}

const headingComponents = {
  h1: H1,
  h2: H2,
  h3: H3,
  h4: H4,
  h5: H5,
  h6: H6,
};

/** Custom link component that handles TOC anchor navigation */
function TocLink({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  if (href?.startsWith("#")) {
    const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
      e.preventDefault();
      const targetId = href.slice(1);
      const element = document.getElementById(targetId);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "start" });
        // Update URL hash without jumping
        window.history.replaceState(null, "", href);
      }
    };
    return (
      <a href={href} onClick={handleClick} {...props}>
        {children}
      </a>
    );
  }
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
      {children}
    </a>
  );
}

/** Sidebar TOC with active section highlighting */
function TableOfContents({
  entries,
  activeSlug,
  onNavigate,
}: {
  entries: { level: number; text: string; slug: string }[];
  activeSlug: string;
  onNavigate: (slug: string) => void;
}) {
  if (entries.length === 0) return null;

  return (
    <nav className="sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
        On this page
      </p>
      <ul className="space-y-1">
        {entries.map((entry) => (
          <li key={entry.slug}>
            <button
              onClick={() => onNavigate(entry.slug)}
              className={cn(
                "block w-full text-left text-sm py-1 transition-colors hover:text-clevr-dark-navy",
                entry.level === 3 ? "pl-4" : "pl-0",
                activeSlug === entry.slug
                  ? "text-clevr-dark-navy font-medium border-l-2 border-clevr-medium-teal pl-3"
                  : "text-muted-foreground"
              )}
            >
              {entry.text}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Guide content with TOC sidebar and active section tracking */
function GuideContent({ guide }: { guide: GuideInfo }) {
  const [activeSlug, setActiveSlug] = useState("");
  const contentRef = useRef<HTMLDivElement>(null);

  const toc = useMemo(() => extractToc(guide.content), [guide.content]);

  // IntersectionObserver to track which heading is in view
  useEffect(() => {
    if (!contentRef.current || toc.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        // Find the topmost visible heading
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSlug(entry.target.id);
            break;
          }
        }
      },
      { rootMargin: "-80px 0px -70% 0px", threshold: 0 }
    );

    // Observe all heading elements
    const headings = contentRef.current.querySelectorAll("h2[id], h3[id]");
    headings.forEach((heading) => observer.observe(heading));

    return () => observer.disconnect();
  }, [toc, guide.id]);

  const handleNavigate = useCallback((slug: string) => {
    const element = document.getElementById(slug);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
      setActiveSlug(slug);
      window.history.replaceState(null, "", `#${slug}`);
    }
  }, []);

  const processedContent = guide.content.replace(
    /\(screenshots\//g,
    "(/docs/screenshots/"
  );

  return (
    <div className="flex gap-8">
      {/* Main content */}
      <div className="flex-1 min-w-0">
        <Card>
          <CardContent className="pt-6" ref={contentRef}>
            <div className="prose prose-slate max-w-none prose-headings:text-clevr-dark-navy prose-a:text-clevr-teal-blue prose-img:rounded-lg prose-img:shadow-card">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  ...headingComponents,
                  a: TocLink,
                }}
              >
                {processedContent}
              </ReactMarkdown>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* TOC sidebar - hidden on small screens */}
      {toc.length > 0 && (
        <div className="hidden xl:block w-56 flex-shrink-0">
          <TableOfContents
            entries={toc}
            activeSlug={activeSlug}
            onNavigate={handleNavigate}
          />
        </div>
      )}
    </div>
  );
}

export default function DocsPage() {
  const user = useQuery(api.users.getCurrentUser);

  if (!user) {
    return (
      <div className="max-w-5xl mx-auto py-8 px-4 space-y-4">
        <div className="h-8 w-48 bg-muted animate-pulse rounded" />
        <div className="h-4 w-72 bg-muted animate-pulse rounded" />
        <div className="h-10 w-full bg-muted animate-pulse rounded mt-6" />
        <div className="h-96 w-full bg-muted animate-pulse rounded" />
      </div>
    );
  }

  const userRoles: string[] = user.roles ?? ["employee"];
  const visibleGuides = GUIDES.filter((guide) =>
    guide.roles.some((role) => userRoles.includes(role))
  );

  return (
    <div className="max-w-5xl mx-auto py-8 px-4">
      <h1 className="text-heading-lg font-bold mb-1">Documentation</h1>
      <p className="text-body-sm text-muted-foreground mb-6">
        Guides for using CLEVR Knowledge Hub
      </p>

      <Tabs defaultValue={visibleGuides[0]?.id}>
        <TabsList className="mb-4">
          {visibleGuides.map((guide) => {
            const Icon = ICON_MAP[guide.icon];
            return (
              <TabsTrigger key={guide.id} value={guide.id} className="gap-2">
                {Icon && <Icon className="h-4 w-4" />}
                {guide.title}
              </TabsTrigger>
            );
          })}
        </TabsList>

        {visibleGuides.map((guide) => (
          <TabsContent key={guide.id} value={guide.id}>
            <GuideContent guide={guide} />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
