import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Search, X, FileText, Globe, GraduationCap, Briefcase } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { COMPLEXITY_LEVELS } from "@/lib/constants";
import { useReadSet } from "@/lib/use-read-set";
import { useNavigate } from "@tanstack/react-router";

interface GlobalSearchProps {
  className?: string;
}

export function GlobalSearch({ className }: GlobalSearchProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [jobFunctionFilter, setJobFunctionFilter] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const user = useQuery(api.users.getCurrentUser);
  // Read/opened state — dims results the user has already engaged with.
  const readSet = useReadSet();
  const userJobFunctionIds = user?.jobFunctionIds as string[] | undefined;
  const hasJobFunctions = userJobFunctionIds && userJobFunctionIds.length > 0;

  const jobFunctions = useQuery(api.jobFunctions.list);
  const jobFunctionMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const jf of (jobFunctions ?? []) as { _id: string; name: string }[]) {
      m.set(jf._id, jf.name);
    }
    return m;
  }, [jobFunctions]);

  useEffect(() => {
    if (query.length < 2) {
      setDebouncedQuery("");
      return;
    }
    const timer = setTimeout(() => setDebouncedQuery(query), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const articleResults = useQuery(
    api.articles.search,
    debouncedQuery.length >= 2 ? { searchText: debouncedQuery } : "skip"
  );

  const filteredArticleResults = useMemo(() => {
    if (!articleResults) return articleResults;
    if (!jobFunctionFilter) return articleResults;
    return articleResults.filter(
      (article: { targetRoles?: { jobFunctionId: string; relevanceScore: number }[] }) => {
        if (!article.targetRoles || article.targetRoles.length === 0) return false;
        return article.targetRoles.some((role) => role.jobFunctionId === jobFunctionFilter);
      }
    );
  }, [articleResults, jobFunctionFilter]);

  const domainResults = useQuery(
    api.domains.search,
    debouncedQuery.length >= 2 ? { searchText: debouncedQuery } : "skip"
  );

  const learningPathResults = useQuery(
    api.learningPaths.search,
    debouncedQuery.length >= 2 ? { searchText: debouncedQuery } : "skip"
  );

  const domains = useQuery(api.domains.list);
  type DomainEntry = { _id: string; name: string; color?: string };
  const domainMap = (() => {
    const m = new Map<string, DomainEntry>();
    for (const d of (domains ?? []) as DomainEntry[]) m.set(d._id, d);
    return m;
  })();

  const isLoading =
    debouncedQuery.length >= 2 &&
    (articleResults === undefined || domainResults === undefined || learningPathResults === undefined);

  const hasResults =
    (filteredArticleResults && filteredArticleResults.length > 0) ||
    (domainResults && domainResults.length > 0) ||
    (learningPathResults && learningPathResults.length > 0);

  useEffect(() => {
    setIsOpen(debouncedQuery.length >= 2);
  }, [debouncedQuery]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      setIsOpen(false);
      inputRef.current?.blur();
    }
  }, []);

  function handleArticleClick(articleId: string) {
    setIsOpen(false);
    setQuery("");
    void navigate({ to: `/articles/${articleId}` });
  }

  function handleDomainClick(domainSlug: string) {
    setIsOpen(false);
    setQuery("");
    void navigate({ to: `/explore`, search: { domain: domainSlug } });
  }

  function handleLearningPathClick(pathId: string) {
    setIsOpen(false);
    setQuery("");
    void navigate({ to: `/101s/${pathId}` });
  }

  function clearSearch() {
    setQuery("");
    setDebouncedQuery("");
    setJobFunctionFilter(null);
    setIsOpen(false);
    inputRef.current?.focus();
  }

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => { if (debouncedQuery.length >= 2) setIsOpen(true); }}
          placeholder="Search knowledge base..."
          className="pl-9 pr-8 bg-clevr-light-gray border-none focus-visible:ring-clevr-teal-blue"
        />
        {query && (
          <button
            onClick={clearSearch}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-md border shadow-lg max-h-96 overflow-y-auto z-50">
          {hasJobFunctions && debouncedQuery.length >= 2 && (
            <div className="flex items-center gap-2 px-4 py-2 border-b bg-white">
              <Briefcase className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span className="text-xs text-muted-foreground shrink-0">Role:</span>
              <div className="flex gap-1.5 overflow-x-auto">
                <button
                  onClick={() => setJobFunctionFilter(null)}
                  className={cn(
                    "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium transition-colors whitespace-nowrap",
                    !jobFunctionFilter
                      ? "bg-clevr-dark-navy text-white"
                      : "bg-clevr-light-gray text-clevr-dark-navy hover:bg-clevr-cool-gray/40"
                  )}
                >
                  All
                </button>
                {userJobFunctionIds.map((jfId: string) => {
                  const name = jobFunctionMap.get(jfId);
                  if (!name) return null;
                  return (
                    <button
                      key={jfId}
                      onClick={() => setJobFunctionFilter(jobFunctionFilter === jfId ? null : jfId)}
                      className={cn(
                        "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium transition-colors whitespace-nowrap",
                        jobFunctionFilter === jfId
                          ? "bg-clevr-medium-teal text-white"
                          : "bg-clevr-light-gray text-clevr-dark-navy hover:bg-clevr-cool-gray/40"
                      )}
                    >
                      {name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {isLoading ? (
            <div className="px-4 py-3 text-sm text-muted-foreground">Searching...</div>
          ) : !hasResults ? (
            <div className="px-4 py-6 text-center">
              <p className="text-sm text-muted-foreground">No results found for &quot;{debouncedQuery}&quot;</p>
              <p className="text-xs text-muted-foreground mt-1">Try a different search term or browse by domain.</p>
            </div>
          ) : (
            <div className="py-1">
              {filteredArticleResults && filteredArticleResults.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 px-4 py-2 bg-clevr-light-gray/50">
                    <FileText className="h-3.5 w-3.5 text-clevr-slate-blue" />
                    <span className="text-xs font-semibold text-clevr-slate-blue uppercase tracking-wide">Resources</span>
                    <span className="text-xs text-muted-foreground">({filteredArticleResults.length})</span>
                  </div>
                  <ul>
                    {filteredArticleResults.map((article: { _id: string; title: string; domainId: string; difficulty: keyof typeof COMPLEXITY_LEVELS }) => {
                      const domain = domainMap.get(article.domainId);
                      const diffConfig = COMPLEXITY_LEVELS[article.difficulty];
                      const isRead = readSet.has(article._id);
                      return (
                        <li key={article._id}>
                          <button
                            onClick={() => handleArticleClick(article._id)}
                            className={cn(
                              "w-full text-left px-4 py-2.5 hover:bg-clevr-light-gray transition-colors flex items-center gap-3",
                              isRead && "opacity-60 hover:opacity-100"
                            )}
                          >
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-clevr-dark-navy truncate">{article.title}</p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {domain && (
                                <Badge variant="outline" className="text-tiny" style={{ borderColor: domain.color ?? "#B1BEC4", color: domain.color ?? "#B1BEC4" }}>
                                  {domain.name}
                                </Badge>
                              )}
                              <Badge className="text-tiny" style={{ backgroundColor: diffConfig.color, color: "#fff", border: "none" }}>
                                {diffConfig.label}
                              </Badge>
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {domainResults && domainResults.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 px-4 py-2 bg-clevr-light-gray/50">
                    <Globe className="h-3.5 w-3.5 text-clevr-slate-blue" />
                    <span className="text-xs font-semibold text-clevr-slate-blue uppercase tracking-wide">Domains</span>
                    <span className="text-xs text-muted-foreground">({domainResults.length})</span>
                  </div>
                  <ul>
                    {domainResults.map((domain: { _id: string; name: string; slug: string; color?: string }) => (
                      <li key={domain._id}>
                        <button
                          onClick={() => handleDomainClick(domain.slug)}
                          className="w-full text-left px-4 py-2.5 hover:bg-clevr-light-gray transition-colors flex items-center gap-3"
                        >
                          <div className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: domain.color ?? "#B1BEC4" }} />
                          <span className="text-sm font-medium text-clevr-dark-navy">{domain.name}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {learningPathResults && learningPathResults.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 px-4 py-2 bg-clevr-light-gray/50">
                    <GraduationCap className="h-3.5 w-3.5 text-clevr-slate-blue" />
                    <span className="text-xs font-semibold text-clevr-slate-blue uppercase tracking-wide">Learning Paths</span>
                    <span className="text-xs text-muted-foreground">({learningPathResults.length})</span>
                  </div>
                  <ul>
                    {learningPathResults.map((path: { _id: string; name: string; slug: string; domainId: string }) => {
                      const domain = domainMap.get(path.domainId);
                      return (
                        <li key={path._id}>
                          <button
                            onClick={() => handleLearningPathClick(path._id)}
                            className="w-full text-left px-4 py-2.5 hover:bg-clevr-light-gray transition-colors flex items-center gap-3"
                          >
                            <GraduationCap className="h-4 w-4 text-clevr-medium-teal shrink-0" />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-clevr-dark-navy truncate">{path.name}</p>
                            </div>
                            {domain && (
                              <Badge variant="outline" className="text-tiny shrink-0" style={{ borderColor: domain.color ?? "#B1BEC4", color: domain.color ?? "#B1BEC4" }}>
                                {domain.name}
                              </Badge>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
