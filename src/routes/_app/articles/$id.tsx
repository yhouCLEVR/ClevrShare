import { createFileRoute } from "@tanstack/react-router";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { DifficultyBadge } from "@/components/articles/difficulty-badge";
import { TemplateBadge } from "@/components/articles/template-badge";
import { ArrowLeft, Clock, ExternalLink, Calendar, User, Play, Headphones } from "lucide-react";
import { getContentTypeLabels } from "@/lib/content-type-labels";

export const Route = createFileRoute("/_app/articles/$id")({ component: ArticlePage });

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function ArticlePage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const articleId = id as Id<"articles">;

  const article = useQuery(api.articles.getById, { id: articleId });
  const tags = useQuery(api.tags.getByArticle, { articleId });
  const domains = useQuery(api.domains.list);

  if (article === undefined) {
    return <div className="p-8 text-center text-muted-foreground">Loading...</div>;
  }
  if (article === null) {
    return (
      <div className="p-8 text-center">
        <h1 className="text-2xl font-bold text-destructive">Article Not Found</h1>
        <Button variant="outline" className="mt-4" onClick={() => navigate({ to: ".." })}>
          Go Back
        </Button>
      </div>
    );
  }

  const domain = domains?.find((d: { _id: Id<"domains">; color?: string; name: string }) => d._id === article.domainId);

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      {/* Back button */}
      <Button variant="ghost" size="sm" onClick={() => navigate({ to: ".." })}>
        <ArrowLeft className="h-4 w-4 mr-1" />
        Back
      </Button>

      {/* Badges */}
      <div className="flex items-center gap-2 flex-wrap">
        {domain && (
          <span
            className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium text-white"
            style={{ backgroundColor: domain.color ?? "#94B8BF" }}
          >
            {domain.name}
          </span>
        )}
        <DifficultyBadge difficulty={article.difficulty} />
        <TemplateBadge templateType={article.templateType} />
      </div>

      {/* Title */}
      <h1 className="text-heading-xl text-clevr-dark-navy">{article.title}</h1>

      {/* Curator note */}
      {article.curatorNote && (
        <div className="rounded-lg bg-clevr-light-gray border-l-4 border-clevr-warm-tan p-4">
          <p className="text-body text-clevr-dark-navy italic">
            &ldquo;{article.curatorNote}&rdquo;
          </p>
        </div>
      )}

      {/* Description */}
      {article.description && (
        <div>
          <h2 className="text-heading-md text-clevr-dark-navy mb-2">About</h2>
          <p className="text-body text-muted-foreground whitespace-pre-wrap">
            {article.description}
          </p>
        </div>
      )}

      {/* Metadata */}
      <div className="flex items-center gap-6 text-body-sm text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <Calendar className="h-4 w-4 text-clevr-medium-teal" />
          {formatDate(article.createdAt)}
        </span>
        <span className="flex items-center gap-1.5">
          <Clock className="h-4 w-4 text-clevr-medium-teal" />
          {article.estimatedReadTime} min {getContentTypeLabels(article.templateType).timeSuffix}
        </span>
        {article.isInternal && (
          <span className="flex items-center gap-1.5">
            <User className="h-4 w-4 text-clevr-medium-teal" />
            Internal
          </span>
        )}
      </div>

      {/* Tags */}
      {tags && tags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {tags.map((tag: { _id: Id<"tags">; name: string }) => (
            <span
              key={tag._id}
              className="inline-flex items-center rounded-full bg-clevr-light-gray px-3 py-1 text-body-sm text-clevr-dark-navy"
            >
              {tag.name}
            </span>
          ))}
        </div>
      )}

      {/* CTA */}
      {(() => {
        const labels = getContentTypeLabels(article.templateType);
        const CtaIcon = labels.iconHint === "play" ? Play : labels.iconHint === "headphones" ? Headphones : ExternalLink;
        return (
          <Button
            className="w-full bg-clevr-dark-navy hover:bg-clevr-deep-teal text-white"
            size="lg"
            asChild
          >
            <a href={article.url} target="_blank" rel="noopener noreferrer">
              <CtaIcon className="h-4 w-4 mr-2" />
              {labels.ctaLabel}
            </a>
          </Button>
        );
      })()}

      {/* Placeholder */}
      <p className="text-body-sm text-muted-foreground italic text-center">
        Engagement and related articles coming soon.
      </p>
    </div>
  );
}
