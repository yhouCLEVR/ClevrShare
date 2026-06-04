"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Share2, Check } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

interface ShareButtonProps {
  articleId: Id<"articles">;
}

export function ShareButton({ articleId }: ShareButtonProps) {
  const generateShareLink = useMutation(api.sharing.generateShareLink);
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleShare() {
    if (loading) return;
    setLoading(true);

    try {
      const token = await generateShareLink({ articleId });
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
        title: "Failed to generate share link",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleShare}
      disabled={loading}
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
  );
}
