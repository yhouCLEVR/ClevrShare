import { createFileRoute } from "@tanstack/react-router";
import { useNavigate } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Share2, Check, ArrowLeft, AlertCircle } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { Id } from "@/convex/_generated/dataModel";
import { ArticleDetail } from "@/components/articles/article-detail";

export const Route = createFileRoute("/_app/shared/$token")({ component: SharedPage });

function SharedPage() {
  const { token } = Route.useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const resolveShareLink = useMutation(api.sharing.resolveShareLink);
  const [error, setError] = useState(false);
  const [resolving, setResolving] = useState(true);
  const [articleId, setArticleId] = useState<Id<"articles"> | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function resolve() {
      try {
        const result = await resolveShareLink({ token });
        if (cancelled) return;

        if (result) {
          setArticleId(result.articleId as Id<"articles">);
          setResolving(false);
        } else {
          setError(true);
          setResolving(false);
        }
      } catch {
        if (!cancelled) {
          setError(true);
          setResolving(false);
        }
      }
    }

    resolve();
    return () => {
      cancelled = true;
    };
  }, [token, resolveShareLink]);

  const handleCopyShareLink = async () => {
    try {
      const url = `${window.location.origin}/shared/${token}`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast({
        title: "Share link copied to clipboard!",
        description: "Anyone with this link can view the article.",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({
        title: "Failed to copy link",
        variant: "destructive",
      });
    }
  };

  if (error) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center space-y-4">
        <AlertCircle className="h-12 w-12 text-destructive" />
        <h1 className="text-2xl font-bold text-destructive">Link Not Found</h1>
        <p className="text-muted-foreground text-center max-w-md">
          This share link is invalid or has been removed.
        </p>
        <Button
          onClick={() => { window.location.href = "/dashboard"; }}
          className="bg-clevr-dark-navy hover:bg-clevr-deep-teal text-white"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Go to Dashboard
        </Button>
      </div>
    );
  }

  if (resolving) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-clevr-medium-teal border-t-transparent" />
        <p className="mt-4 text-muted-foreground">Opening shared article...</p>
      </div>
    );
  }

  // B-01: Show article with properly styled share button
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center space-y-4">
      <p className="text-muted-foreground">Shared article</p>
      <Button
        variant="outline"
        size="sm"
        onClick={handleCopyShareLink}
      >
        {copied ? (
          <>
            <Check className="mr-2 h-4 w-4" />
            Copied!
          </>
        ) : (
          <>
            <Share2 className="mr-2 h-4 w-4" />
            Share
          </>
        )}
      </Button>

      {/* Open the article detail modal */}
      <ArticleDetail
        articleId={articleId}
        onClose={() => { window.location.href = "/dashboard"; }}
      />
    </div>
  );
}
