import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { ArticleCard, ArticleWithDomain } from "@/components/articles/article-card";
import { ArticleDetail } from "@/components/articles/article-detail";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";
import { FirstSessionNudge, BadgeEarnedToast } from "@/components/onboarding/first-session-nudge";
import { DifficultyBadge } from "@/components/articles/difficulty-badge";
import { TemplateBadge } from "@/components/articles/template-badge";
import { BookmarkButton } from "@/components/engagement/bookmark-button";
import { proxyImageUrl } from "@/lib/image-proxy";
import { isArticleRead } from "@/lib/engagement";
import {
  BookOpen,
  Compass,
  TrendingUp,
  Users,
  Clock,
  Heart,
  Sparkles,
  GraduationCap,
} from "lucide-react";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/dashboard")({ component: DashboardPage });

// ===========================================================================
// HELPERS
// ===========================================================================

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

/** Returns true if the article was created within the last 7 days. */
function isNewArticle(createdAt: number): boolean {
  return createdAt > Date.now() - SEVEN_DAYS_MS;
}

/** Generates a CSS gradient based on a domain's brand color (fallback for cards without images). */
function domainGradient(color?: string): string {
  const base = color ?? "#94B8BF";
  return `linear-gradient(135deg, ${base}cc 0%, ${base}66 100%)`;
}

// ===========================================================================
// FEED SKELETON
// Shimmer loading placeholder shown while feed data is being fetched.
// Mirrors the layout structure (bento hero + grid) to prevent layout shift.
// ===========================================================================

function FeedSkeleton() {
  return (
    <div className="space-y-10 animate-pulse">
      {/* Highlighted skeleton */}
      <div className="space-y-4">
        <div className="h-6 w-40 bg-clevr-light-gray rounded" />
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          <div className="lg:col-span-3 h-[400px] bg-clevr-light-gray rounded-xl" />
          <div className="lg:col-span-2 space-y-3">
            <div className="h-[124px] bg-clevr-light-gray rounded-xl" />
            <div className="h-[124px] bg-clevr-light-gray rounded-xl" />
            <div className="h-[124px] bg-clevr-light-gray rounded-xl" />
          </div>
        </div>
      </div>
      {/* For You skeleton */}
      <div className="space-y-4">
        <div className="h-6 w-32 bg-clevr-light-gray rounded" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((j) => (
            <div key={j} className="h-48 bg-clevr-light-gray rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  );
}

// ===========================================================================
// HIGHLIGHTED CARD
// The large hero card used in the bento layout. Takes ~60% width (3/5 cols).
// Renders the article's cover image as ~80% of the card area with a dark
// gradient overlay. Title, domain badge, difficulty, template type, and
// metadata (read time, likes) are overlaid at the bottom. No description.
// Falls back to a domain-colored gradient when no cover image is available.
// ===========================================================================

function HighlightedCard({
  article,
  isBookmarked,
  isRead,
  onClick,
}: {
  article: ArticleWithDomain;
  isBookmarked: boolean;
  isRead?: boolean;
  onClick: () => void;
}) {
  const [imgError, setImgError] = useState(false);
  const hasCover = article.coverImage && !imgError;

  return (
    <div
      onClick={onClick}
      className={`group relative rounded-xl overflow-hidden cursor-pointer h-full min-h-[400px] shadow-card hover:shadow-card-hover transition-all ${
        isRead ? "opacity-70 hover:opacity-100" : ""
      }`}
    >
      {/* Full background image or gradient — fills entire card */}
      {hasCover ? (
        <img
          src={proxyImageUrl(article.coverImage!)}
          alt=""
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          onError={() => setImgError(true)}
        />
      ) : (
        <div
          className="absolute inset-0 w-full h-full"
          style={{ background: domainGradient(article.domain?.color) }}
        />
      )}

      {/* Gradient overlay at bottom for text readability */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

      {/* Bookmark button (top-right) */}
      <div className="absolute top-3 right-3 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
        <BookmarkButton
          articleId={article._id}
          isBookmarked={isBookmarked}
          size="md"
        />
      </div>

      {/* NEW badge */}
      {isNewArticle(article.createdAt) && (
        <span className="absolute top-3 left-3 z-10 inline-flex items-center rounded-full bg-green-500 px-2 py-0.5 text-[10px] font-bold uppercase text-white shadow-sm">
          NEW
        </span>
      )}

      {/* Overlay content — pinned to bottom ~20% */}
      <div className="absolute bottom-0 left-0 right-0 p-5 space-y-2.5">
        {/* Badges row */}
        <div className="flex items-center gap-2 flex-wrap">
          {article.domain && (
            <span
              className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium text-white"
              style={{ backgroundColor: article.domain.color ?? "#94B8BF" }}
            >
              {article.domain.name}
            </span>
          )}
          <DifficultyBadge difficulty={article.difficulty} />
          <TemplateBadge templateType={article.templateType} />
        </div>

        {/* Title — no description */}
        <h3 className="text-xl font-bold text-white leading-snug line-clamp-2 drop-shadow-sm">
          {article.title}
        </h3>

        {/* Metadata row */}
        <div className="flex items-center gap-4 text-xs text-white/70">
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {article.estimatedReadTime}m read
          </span>
          {(article.likeCount ?? 0) > 0 && (
            <span className="flex items-center gap-1">
              <Heart className="h-3.5 w-3.5" />
              {article.likeCount}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// ===========================================================================
// COMPACT CARD
// Small horizontal card used in the bento layout's right column (3 stacked).
// Shows a thumbnail image on the left (~110px) and title, domain pill, and
// metadata (read time, likes) on the right. Used alongside the HighlightedCard
// to form the bento "hero + 3 side cards" pattern.
// ===========================================================================

function CompactCard({
  article,
  isBookmarked,
  isRead,
  onClick,
}: {
  article: ArticleWithDomain;
  isBookmarked: boolean;
  isRead?: boolean;
  onClick: () => void;
}) {
  const [imgError, setImgError] = useState(false);
  const hasCover = article.coverImage && !imgError;

  return (
    <div
      onClick={onClick}
      className={`group relative flex rounded-xl shadow-card hover:shadow-card-hover transition-all cursor-pointer overflow-hidden h-full ${
        isRead ? "bg-clevr-light-gray/50 opacity-70 hover:opacity-100" : "bg-white"
      }`}
    >
      {/* Thumbnail — left side */}
      <div className="flex-shrink-0 w-[110px] overflow-hidden">
        {hasCover ? (
          <img
            src={proxyImageUrl(article.coverImage!)}
            alt=""
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.05]"
            onError={() => setImgError(true)}
          />
        ) : (
          <div
            className="w-full h-full"
            style={{ background: domainGradient(article.domain?.color) }}
          />
        )}
      </div>

      {/* Bookmark on hover */}
      <div className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
        <BookmarkButton
          articleId={article._id}
          isBookmarked={isBookmarked}
          size="sm"
        />
      </div>

      {/* Content — right side */}
      <div className="flex flex-col justify-center flex-1 p-3 min-w-0 space-y-1.5">
        {/* Domain pill */}
        {article.domain && (
          <span
            className="self-start inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium text-white"
            style={{ backgroundColor: article.domain.color ?? "#94B8BF" }}
          >
            {article.domain.name}
          </span>
        )}
        {/* Title — 2 lines max */}
        <h4 className="text-sm font-semibold text-clevr-dark-navy line-clamp-2 group-hover:text-clevr-medium-teal transition-colors leading-snug">
          {article.title}
        </h4>
        {/* Meta */}
        <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-0.5">
            <Clock className="h-3 w-3" />
            {article.estimatedReadTime}m
          </span>
          {(article.likeCount ?? 0) > 0 && (
            <span className="flex items-center gap-0.5">
              <Heart className="h-3 w-3" />
              {article.likeCount}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// ===========================================================================
// BENTO SECTION
// Reusable section layout used for "Highlighted" and "For You" sections.
// Splits articles into 3 tiers:
//   1. articles[0]    → HighlightedCard (large hero, 3/5 cols left)
//   2. articles[1..3] → 3 CompactCards (stacked, 2/5 cols right)
//   3. articles[4+]   → Standard ArticleCard grid (3 cols, overflow below)
// Includes a section header with icon, title, and optional "See all" link.
// ===========================================================================

function BentoSection({
  title,
  icon,
  articles,
  bookmarkedSet,
  readSet,
  onArticleClick,
  seeAllHref,
}: {
  title: string;
  icon: React.ReactNode;
  articles: ArticleWithDomain[];
  bookmarkedSet: Set<string>;
  readSet: Set<string>;
  onArticleClick: (id: string) => void;
  seeAllHref?: string;
}) {
  if (articles.length === 0) return null;

  const featured = articles[0];
  const stacked = articles.slice(1, 4); // 3 compact cards
  const overflow = articles.slice(4);

  return (
    <section className="space-y-4">
      {/* Section header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-clevr-medium-teal">{icon}</span>
          <h2 className="text-xl font-bold text-clevr-dark-navy">{title}</h2>
        </div>
        {seeAllHref && (
          <a
            href={seeAllHref}
            className="text-sm text-clevr-medium-teal hover:text-clevr-deep-teal font-medium transition-colors"
          >
            See all &rarr;
          </a>
        )}
      </div>

      {/* Bento grid: big hero left + 3 stacked right */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Hero card — 3 cols */}
        <div className="lg:col-span-3">
          <HighlightedCard
            article={featured}
            isBookmarked={bookmarkedSet.has(featured._id.toString())}
            isRead={readSet.has(featured._id.toString())}
            onClick={() => onArticleClick(featured._id)}
          />
        </div>

        {/* 3 stacked compact cards — 2 cols */}
        {stacked.length > 0 && (
          <div className="lg:col-span-2 flex flex-col gap-3">
            {stacked.map((article: ArticleWithDomain) => (
              <div key={article._id} className="flex-1 min-h-0">
                <CompactCard
                  article={article}
                  isBookmarked={bookmarkedSet.has(article._id.toString())}
                  isRead={readSet.has(article._id.toString())}
                  onClick={() => onArticleClick(article._id)}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Overflow grid — 3 columns */}
      {overflow.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
          {overflow.map((article: ArticleWithDomain) => (
            <ArticleCard
              key={article._id}
              article={article}
              isBookmarked={bookmarkedSet.has(article._id.toString())}
              isNew={isNewArticle(article.createdAt)}
              isRead={readSet.has(article._id.toString())}
              onClick={() => onArticleClick(article._id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

// ===========================================================================
// GRID SECTION
// Standard 3-column card grid used for secondary sections like
// "What your team is reading". All articles rendered equally as ArticleCards
// (no hero/featured treatment). Includes header with icon and optional link.
// ===========================================================================

function GridSection({
  title,
  icon,
  articles,
  bookmarkedSet,
  readSet,
  onArticleClick,
  seeAllHref,
}: {
  title: string;
  icon: React.ReactNode;
  articles: ArticleWithDomain[];
  bookmarkedSet: Set<string>;
  readSet: Set<string>;
  onArticleClick: (id: string) => void;
  seeAllHref?: string;
}) {
  if (articles.length === 0) return null;

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-clevr-medium-teal">{icon}</span>
          <h2 className="text-xl font-bold text-clevr-dark-navy">{title}</h2>
        </div>
        {seeAllHref && (
          <a
            href={seeAllHref}
            className="text-sm text-clevr-medium-teal hover:text-clevr-deep-teal font-medium transition-colors"
          >
            See all &rarr;
          </a>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {articles.map((article: ArticleWithDomain) => (
          <ArticleCard
            key={article._id}
            article={article}
            isBookmarked={bookmarkedSet.has(article._id.toString())}
            isNew={isNewArticle(article.createdAt)}
            isRead={readSet.has(article._id.toString())}
            onClick={() => onArticleClick(article._id)}
          />
        ))}
      </div>
    </section>
  );
}

// ===========================================================================
// MAIN PAGE
//
// Dashboard layout (top to bottom):
//   1. Welcome header — "Welcome, {name}" greeting
//   2. HIGHLIGHTED section — Bento layout (hero + 3 compact cards).
//      Sources: pushed > popular > recommended > team > continue reading.
//      Padded with dummy articles when real data is sparse.
//   3. CONTINUE LEARNING section — Horizontal scroll of learning path
//      progress cards. Only shows paths that are in-progress (started
//      but not yet 100% complete). Each card shows domain, name, and
//      progress bar with "X of Y completed".
//   4. FOR YOU section — Bento layout (hero + 3 compact cards + overflow).
//      Sources: remaining articles not already in Highlighted, padded
//      with dummy articles.
//   5. WHAT YOUR TEAM IS READING section — Standard 3-column card grid
//      showing articles engaged with by the user's team members.
//
// Data hooks:
//   - getCurrentUser: user profile + onboarding status
//   - getPersonalizedFeed: pushed, continueReading, newForYou,
//     popularThisWeek, fromYourTeam article arrays
//   - getMyBookmarkedIds: set of bookmarked article IDs
//   - getUserPathSummary: learning path progress for current user
// ===========================================================================

function DashboardPage() {
  const user = useQuery(api.users.getCurrentUser);
  const feed = useQuery(
    api.feed.getPersonalizedFeed,
    user ? {} : "skip"
  );
  const bookmarkedIds = useQuery(
    api.bookmarks.getMyBookmarkedIds,
    user ? {} : "skip"
  );
  const bookmarkedSet = useMemo(
    () =>
      new Set(
        (bookmarkedIds ?? []).map((id: Id<"articles">) => id.toString())
      ),
    [bookmarkedIds]
  );

  // Continue Learning - learning path progress
  const learningPathSummary = useQuery(
    api.learningPathProgress.getUserPathSummary,
    user ? {} : "skip"
  );

  // Read/opened state for feed articles — dims cards the user has already engaged with.
  const feedArticleIds = useMemo<Id<"articles">[]>(() => {
    if (!feed) return [];
    const seen = new Set<string>();
    const ids: Id<"articles">[] = [];
    for (const section of [
      feed.pushed,
      feed.continueReading,
      feed.newForYou,
      feed.popularThisWeek,
      feed.fromYourTeam,
    ]) {
      for (const a of (section ?? []) as ArticleWithDomain[]) {
        const key = a._id.toString();
        if (!seen.has(key)) {
          seen.add(key);
          ids.push(a._id);
        }
      }
    }
    return ids;
  }, [feed]);

  const interactions = useQuery(
    api.interactions.getMyInteractions,
    feedArticleIds.length > 0 ? { articleIds: feedArticleIds } : "skip"
  );

  const readSet = useMemo(() => {
    const s = new Set<string>();
    if (interactions) {
      for (const [id, interaction] of Object.entries(interactions)) {
        if (isArticleRead(interaction)) s.add(id);
      }
    }
    return s;
  }, [interactions]);

  const [selectedArticleId, setSelectedArticleId] = useState<Id<"articles"> | null>(null);
  const [onboardingJustCompleted, setOnboardingJustCompleted] = useState(false);
  const [isFirstSession, setIsFirstSession] = useState(false);
  const [showBadgeToast, setShowBadgeToast] = useState(false);

  // Loading state
  if (user === undefined) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <FeedSkeleton />
      </div>
    );
  }

  // Onboarding gate
  if (user && !user.onboardingCompleted && !onboardingJustCompleted) {
    return (
      <OnboardingFlow
        userName={user?.name}
        onComplete={() => {
          setOnboardingJustCompleted(true);
          setIsFirstSession(true);
        }}
      />
    );
  }

  const handleArticleClick = (articleId: string) => {
    setSelectedArticleId(articleId as Id<"articles">);
    // Dismiss first-session nudge and show badge toast on first click
    if (isFirstSession) {
      setIsFirstSession(false);
      setShowBadgeToast(true);
    }
  };

  // Extract feed sections
  const pushed: ArticleWithDomain[] = feed?.pushed ?? [];
  const continueReading: ArticleWithDomain[] = feed?.continueReading ?? [];
  const newForYou: ArticleWithDomain[] = feed?.newForYou ?? [];
  const popularThisWeek: ArticleWithDomain[] = feed?.popularThisWeek ?? [];
  const fromYourTeam: ArticleWithDomain[] = feed?.fromYourTeam ?? [];

  const isLoading = feed === undefined;

  // Filter learning paths: only in-progress (started but not 100%)
  const inProgressPaths = (learningPathSummary ?? []).filter(
    (p: { completionPercent: number; completedItems: number }) =>
      p.completedItems > 0 && p.completionPercent < 100
  );

  // ==== SECTION 1: HIGHLIGHTED ====
  // Pick the top 4 articles across all feed sources (priority order:
  // pushed > popular > recommended > team > continue reading).
  const allReal = [...pushed, ...popularThisWeek, ...newForYou, ...fromYourTeam, ...continueReading];
  const seenHighlighted = new Set<string>();
  const highlightedArticles: ArticleWithDomain[] = [];
  for (const a of allReal) {
    if (seenHighlighted.has(a._id.toString())) continue;
    seenHighlighted.add(a._id.toString());
    highlightedArticles.push(a);
    if (highlightedArticles.length >= 4) break;
  }

  // ==== SECTION 3: FOR YOU ====
  // All remaining articles not already used in Highlighted, deduplicated.
  const highlightedIds = new Set(highlightedArticles.map((a: ArticleWithDomain) => a._id.toString()));
  const forYouPool = [...newForYou, ...popularThisWeek, ...fromYourTeam, ...continueReading];
  const seenForYou = new Set<string>();
  const forYouArticles: ArticleWithDomain[] = [];
  for (const a of forYouPool) {
    if (highlightedIds.has(a._id.toString()) || seenForYou.has(a._id.toString())) continue;
    seenForYou.add(a._id.toString());
    forYouArticles.push(a);
  }

  const hasNoContent = highlightedArticles.length === 0 && forYouArticles.length === 0 && fromYourTeam.length === 0;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-10 animate-fade-in">
      {/* Welcome header */}
      <div>
        <h1 className="text-2xl font-bold text-clevr-dark-navy">
          Welcome{user?.name ? `, ${user.name}` : ""}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Your knowledge hub awaits. Explore, learn, and share.
        </p>
      </div>

      {isLoading ? (
        <FeedSkeleton />
      ) : (
        <>
          {/* ── SECTION 1: HIGHLIGHTED ──
              Bento layout: hero card (80% image overlay) + 3 compact side cards.
              Shows the top-priority articles from across all feed sources. */}
          <BentoSection
            title="Highlighted"
            icon={<Sparkles className="h-5 w-5" />}
            articles={highlightedArticles}
            bookmarkedSet={bookmarkedSet}
            readSet={readSet}
            onArticleClick={handleArticleClick}
          />

          {/* ── SECTION 2: CONTINUE LEARNING ──
              Horizontal scroll of learning path progress cards.
              Only shows paths the user has started but not yet completed.
              Each card: domain badge, path name, progress bar, "X of Y completed".
              Links to /101s/{pathId} for the full learning path view. */}
          {inProgressPaths.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-clevr-medium-teal">
                    <GraduationCap className="h-5 w-5" />
                  </span>
                  <h2 className="text-xl font-bold text-clevr-dark-navy">Continue Learning</h2>
                </div>
                <a
                  href="/101s"
                  className="text-sm text-clevr-medium-teal hover:text-clevr-deep-teal font-medium transition-colors"
                >
                  See all &rarr;
                </a>
              </div>
              <div className="flex gap-4 overflow-x-auto pb-2 -mx-1 px-1">
                {inProgressPaths.map(
                  (path: {
                    pathId: string;
                    pathName: string;
                    domainName: string;
                    domainColor?: string;
                    totalItems: number;
                    completedItems: number;
                    completionPercent: number;
                  }) => (
                    <Link
                      key={path.pathId}
                      to={`/101s/${path.pathId}`}
                      className="flex-shrink-0 w-[280px] bg-white rounded-xl shadow-card hover:shadow-card-hover transition-shadow p-4 space-y-3 border-t-4"
                      style={{ borderTopColor: path.domainColor ?? "#94B8BF" }}
                    >
                      <span
                        className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium text-white"
                        style={{ backgroundColor: path.domainColor ?? "#94B8BF" }}
                      >
                        {path.domainName}
                      </span>
                      <h3 className="text-sm font-semibold text-clevr-dark-navy line-clamp-2 break-words" title={path.pathName}>
                        {path.pathName}
                      </h3>
                      <div className="space-y-1.5">
                        <div className="w-full bg-clevr-light-gray rounded-full h-2">
                          <div
                            className="bg-clevr-medium-teal h-2 rounded-full transition-all"
                            style={{ width: `${path.completionPercent}%` }}
                          />
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {path.completedItems} of {path.totalItems} completed
                        </p>
                      </div>
                    </Link>
                  )
                )}
              </div>
            </section>
          )}

          {/* ── SECTION 3: FOR YOU ──
              Bento layout: hero card + 3 compact side cards + overflow grid.
              Shows remaining recommended/popular/team articles not already
              in Highlighted, padded with dummy data. Links to /explore. */}
          <BentoSection
            title="For You"
            icon={<Compass className="h-5 w-5" />}
            articles={forYouArticles}
            bookmarkedSet={bookmarkedSet}
            readSet={readSet}
            onArticleClick={handleArticleClick}
            seeAllHref="/explore"
          />

          {/* ── SECTION 4: WHAT YOUR TEAM IS READING ──
              Standard 3-column card grid (no hero treatment).
              Shows articles that the user's team members have engaged with.
              Data source: fromYourTeam from the personalized feed. */}
          <GridSection
            title="What your team is reading"
            icon={<Users className="h-5 w-5" />}
            articles={fromYourTeam}
            bookmarkedSet={bookmarkedSet}
            readSet={readSet}
            onArticleClick={handleArticleClick}
          />

          {/* Empty state */}
          {hasNoContent && (
            <div className="text-center py-20">
              <Compass className="h-12 w-12 text-clevr-cool-gray mx-auto mb-4" />
              <h2 className="text-lg font-bold text-clevr-dark-navy mb-2">
                Your feed is being prepared
              </h2>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                Articles will appear here as content is published. Check back
                soon or explore available domains.
              </p>
              <Link
                to="/explore"
                className="inline-flex items-center gap-2 mt-6 text-sm text-clevr-medium-teal hover:text-clevr-deep-teal font-medium transition-colors"
              >
                <Compass className="h-4 w-4" />
                Explore all content
              </Link>
            </div>
          )}
        </>
      )}

      {/* Article detail modal */}
      <ArticleDetail
        articleId={selectedArticleId}
        onClose={() => setSelectedArticleId(null)}
      />

      {/* First-session nudges */}
      <FirstSessionNudge
        active={isFirstSession}
        onDismiss={() => setIsFirstSession(false)}
      />
      <BadgeEarnedToast show={showBadgeToast} />
    </div>
  );
}
