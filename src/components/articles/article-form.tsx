"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";
import { TEMPLATES, COMPLEXITY_LEVELS } from "@/lib/constants";
import { ImagePicker } from "./image-picker";
import { Loader2, Trash2 } from "lucide-react";

interface ArticleFormProps {
  articleId?: Id<"articles">;
  onSuccess?: () => void;
}

type FormData = {
  title: string;
  url: string;
  coverImage: string;
  description: string;
  curatorNote: string;
  domainId: string;
  difficulty: string;
  templateType: string;
  isInternal: boolean;
  estimatedReadTime: string;
  expiryDate: string;
};

// Character limits matching backend validation
const FIELD_LIMITS = {
  title: 150,
  description: 500,
  curatorNote: 300,
} as const;

const emptyForm: FormData = {
  title: "",
  url: "",
  coverImage: "",
  description: "",
  curatorNote: "",
  domainId: "",
  difficulty: "",
  templateType: "",
  isInternal: false,
  estimatedReadTime: "",
  expiryDate: "",
};

const STORAGE_KEY_PREFIX = "clevr-article-draft-";

function getStorageKey(userId: string | undefined): string {
  return `${STORAGE_KEY_PREFIX}${userId ?? "anon"}`;
}

function isFormDirty(form: FormData): boolean {
  return Object.entries(form).some(([key, value]) => {
    if (key === "isInternal") return value !== false;
    return typeof value === "string" && value !== "";
  });
}

export function ArticleForm({ articleId, onSuccess }: ArticleFormProps) {
  const { toast } = useToast();
  const currentUser = useQuery(api.users.getCurrentUser);
  const allDomains = useQuery(api.domains.list);
  const allTags = useQuery(api.tags.list);

  const isAdmin = (currentUser?.roles ?? []).includes("admin");
  const domains = allDomains
    ? isAdmin
      ? allDomains
      : currentUser?.curatorDomainIds?.length
        ? allDomains.filter((d: { _id: Id<"domains"> }) =>
            currentUser.curatorDomainIds!.includes(d._id)
          )
        : []
    : undefined;
  const existingArticle = useQuery(
    api.articles.getById,
    articleId ? { id: articleId } : "skip"
  );
  const existingTags = useQuery(
    api.tags.getByArticle,
    articleId ? { articleId } : "skip"
  );

  const createArticle = useMutation(api.articles.create);
  const updateArticle = useMutation(api.articles.update);
  const createTag = useMutation(api.tags.create);

  const [form, setForm] = useState<FormData>(emptyForm);
  const [selectedTagIds, setSelectedTagIds] = useState<Id<"tags">[]>([]);
  const [newTagName, setNewTagName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [fetchingMeta, setFetchingMeta] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Partial<Record<keyof FormData, string>>>({});
  const initializedRef = useRef(false);
  const isCreateMode = !articleId;

  // F-16: Restore form from localStorage on mount (create mode only)
  useEffect(() => {
    if (isCreateMode && currentUser && !initializedRef.current) {
      initializedRef.current = true;
      try {
        const saved = localStorage.getItem(getStorageKey(currentUser._id));
        if (saved) {
          const parsed = JSON.parse(saved) as Partial<FormData>;
          setForm((prev) => ({ ...prev, ...parsed }));
        }
      } catch {
        // Ignore parse errors
      }
    }
  }, [isCreateMode, currentUser]);

  // F-16: Persist form to localStorage on change (create mode only)
  useEffect(() => {
    if (isCreateMode && currentUser && initializedRef.current) {
      try {
        if (isFormDirty(form)) {
          localStorage.setItem(getStorageKey(currentUser._id), JSON.stringify(form));
        } else {
          localStorage.removeItem(getStorageKey(currentUser._id));
        }
      } catch {
        // Ignore storage errors
      }
    }
  }, [form, isCreateMode, currentUser]);

  // F-16: beforeunload warning when form has unsaved changes (create mode only)
  useEffect(() => {
    if (!isCreateMode) return;
    const handler = (e: BeforeUnloadEvent) => {
      if (isFormDirty(form)) {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [form, isCreateMode]);

  // Pre-fill form when editing
  useEffect(() => {
    if (existingArticle) {
      setForm({
        title: existingArticle.title,
        url: existingArticle.url,
        coverImage: existingArticle.coverImage ?? "",
        description: existingArticle.description ?? "",
        curatorNote: existingArticle.curatorNote ?? "",
        domainId: existingArticle.domainId,
        difficulty: existingArticle.difficulty,
        templateType: existingArticle.templateType,
        isInternal: existingArticle.isInternal ?? false,
        estimatedReadTime: String(existingArticle.estimatedReadTime),
        expiryDate: existingArticle.expiryDate
          ? new Date(existingArticle.expiryDate).toISOString().split("T")[0]
          : "",
      });
    }
  }, [existingArticle]);

  useEffect(() => {
    if (existingTags) {
      setSelectedTagIds(existingTags.map((t: { _id: Id<"tags"> }) => t._id));
    }
  }, [existingTags]);

  const updateField = <K extends keyof FormData>(key: K, value: FormData[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    // Clear validation error when user types
    if (validationErrors[key]) {
      setValidationErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const toggleTag = (tagId: Id<"tags">) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  };

  const handleAddTag = async () => {
    const name = newTagName.trim();
    if (!name) return;
    try {
      const tagId = await createTag({ name });
      setSelectedTagIds((prev) => [...prev, tagId]);
      setNewTagName("");
    } catch (e) {
      toast({ title: "Error creating tag", description: String(e), variant: "destructive" });
    }
  };

  // F-14: Fetch URL metadata via Next.js API route
  const handleFetchMetadata = useCallback(async () => {
    if (!form.url) {
      toast({ title: "Enter a URL first", variant: "destructive" });
      return;
    }

    setFetchingMeta(true);
    try {
      const res = await fetch("/api/fetch-metadata", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: form.url }),
      });
      const data = await res.json();

      if (!res.ok) {
        toast({
          title: "Could not fetch metadata",
          description: data.error ?? "Unknown error",
          variant: "destructive",
        });
        return;
      }

      // Auto-fill empty fields only; do not overwrite user edits
      setForm((prev) => ({
        ...prev,
        title: prev.title || data.title || "",
        description: prev.description || data.description || "",
        coverImage: prev.coverImage || data.image || "",
      }));

      toast({ title: "Metadata fetched successfully" });
    } catch (e) {
      toast({
        title: "Error fetching metadata",
        description: String(e),
        variant: "destructive",
      });
    } finally {
      setFetchingMeta(false);
    }
  }, [form.url, toast]);

  // F-16: Clear form and localStorage
  const handleClearForm = () => {
    setForm(emptyForm);
    setSelectedTagIds([]);
    setValidationErrors({});
    if (currentUser) {
      try {
        localStorage.removeItem(getStorageKey(currentUser._id));
      } catch {
        // Ignore
      }
    }
    toast({ title: "Form cleared" });
  };

  // F-15: Validate all required fields
  const validateForm = (): boolean => {
    const errors: Partial<Record<keyof FormData, string>> = {};

    if (!form.title.trim()) {
      errors.title = "Title is required";
    } else if (form.title.length > FIELD_LIMITS.title) {
      errors.title = `Title must be ${FIELD_LIMITS.title} characters or fewer`;
    }

    if (!form.url.trim()) {
      errors.url = "URL is required";
    }

    if (!form.description.trim()) {
      errors.description = "Description is required";
    } else if (form.description.length > FIELD_LIMITS.description) {
      errors.description = `Description must be ${FIELD_LIMITS.description} characters or fewer`;
    }

    if (form.curatorNote.length > FIELD_LIMITS.curatorNote) {
      errors.curatorNote = `Curator note must be ${FIELD_LIMITS.curatorNote} characters or fewer`;
    }

    if (!form.domainId) {
      errors.domainId = "Domain is required";
    }

    if (!form.difficulty) {
      errors.difficulty = "Difficulty is required";
    }

    if (!form.templateType) {
      errors.templateType = "Template type is required";
    }

    if (!form.estimatedReadTime || parseInt(form.estimatedReadTime) < 1) {
      errors.estimatedReadTime = "Estimated read time is required (min 1 minute)";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      toast({ title: "Please fix the errors below", variant: "destructive" });
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: form.title,
        url: form.url,
        coverImage: form.coverImage || undefined,
        description: form.description || undefined,
        curatorNote: form.curatorNote || undefined,
        domainId: form.domainId as Id<"domains">,
        difficulty: form.difficulty as "beginner" | "intermediate" | "expert",
        templateType: form.templateType as "tutorial" | "quickTip" | "article" | "toolReview" | "podcast" | "video" | "newsletter" | "deepDive" | "externalLink" | "blog",
        isInternal: form.isInternal,
        estimatedReadTime: parseInt(form.estimatedReadTime) || 5,
        tagIds: selectedTagIds,
        expiryDate: form.expiryDate ? new Date(form.expiryDate).getTime() : undefined,
      };

      if (articleId) {
        await updateArticle({ id: articleId, ...payload });
        toast({ title: "Article updated" });
      } else {
        await createArticle(payload);
        toast({ title: "Article created" });
        setForm(emptyForm);
        setSelectedTagIds([]);
        setValidationErrors({});
        // F-16: Clear localStorage after successful creation
        if (currentUser) {
          try {
            localStorage.removeItem(getStorageKey(currentUser._id));
          } catch {
            // Ignore
          }
        }
      }
      onSuccess?.();
    } catch (e) {
      toast({ title: "Error", description: String(e), variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  // Helper: character counter text
  const charCounter = (value: string, limit: number) => {
    const remaining = limit - value.length;
    const isOver = remaining < 0;
    return (
      <span
        className={`text-xs mt-1 block text-right ${
          isOver ? "text-destructive font-medium" : remaining < 20 ? "text-orange-500" : "text-muted-foreground"
        }`}
      >
        {value.length}/{limit}
      </span>
    );
  };

  // Helper: field error message
  const fieldError = (key: keyof FormData) => {
    const error = validationErrors[key];
    if (!error) return null;
    return <p className="text-xs text-destructive mt-1">{error}</p>;
  };

  return (
    <div className="space-y-5 max-w-2xl">
      {/* URL with Fetch Metadata button (F-14) */}
      <div>
        <Label>URL *</Label>
        <div className="flex gap-2">
          <Input
            type="url"
            value={form.url}
            onChange={(e) => updateField("url", e.target.value)}
            placeholder="https://..."
            className={`flex-1 ${validationErrors.url ? "border-destructive" : ""}`}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleFetchMetadata}
            disabled={fetchingMeta || !form.url}
            className="shrink-0"
          >
            {fetchingMeta ? (
              <Loader2 className="h-4 w-4 mr-1 animate-spin" />
            ) : null}
            {fetchingMeta ? "Fetching..." : "Fetch Info"}
          </Button>
        </div>
        {fieldError("url")}
      </div>

      {/* Title with character counter (B-20) */}
      <div>
        <Label>Title *</Label>
        <Input
          value={form.title}
          onChange={(e) => updateField("title", e.target.value)}
          placeholder="Article title"
          maxLength={FIELD_LIMITS.title + 10}
          className={validationErrors.title ? "border-destructive" : ""}
        />
        {charCounter(form.title, FIELD_LIMITS.title)}
        {fieldError("title")}
      </div>

      {/* Cover Image */}
      <ImagePicker
        articleUrl={form.url}
        value={form.coverImage}
        onChange={(url) => updateField("coverImage", url)}
      />

      {/* Description with character counter (B-20, F-15: required) */}
      <div>
        <Label>Description *</Label>
        <Textarea
          value={form.description}
          onChange={(e) => updateField("description", e.target.value)}
          placeholder="Brief summary of the article"
          rows={3}
          maxLength={FIELD_LIMITS.description + 10}
          className={validationErrors.description ? "border-destructive" : ""}
        />
        {charCounter(form.description, FIELD_LIMITS.description)}
        {fieldError("description")}
      </div>

      {/* Curator Note with character counter (B-20) */}
      <div>
        <Label>Curator Note</Label>
        <Textarea
          value={form.curatorNote}
          onChange={(e) => updateField("curatorNote", e.target.value)}
          placeholder="Why is this article worth reading?"
          rows={2}
          maxLength={FIELD_LIMITS.curatorNote + 10}
          className={validationErrors.curatorNote ? "border-destructive" : ""}
        />
        {charCounter(form.curatorNote, FIELD_LIMITS.curatorNote)}
        {fieldError("curatorNote")}
      </div>

      {/* Domain (F-15: required) */}
      <div>
        <Label>Domain *</Label>
        {!isAdmin && domains?.length === 0 ? (
          <p className="text-sm text-muted-foreground mt-1">
            No domains assigned. Contact an admin to get curator access.
          </p>
        ) : (
          <Select value={form.domainId} onValueChange={(v) => updateField("domainId", v)}>
            <SelectTrigger className={validationErrors.domainId ? "border-destructive" : ""}>
              <SelectValue placeholder="Select domain..." />
            </SelectTrigger>
            <SelectContent>
              {domains?.map((d: { _id: Id<"domains">; name: string }) => (
                <SelectItem key={d._id} value={d._id}>
                  {d.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        {fieldError("domainId")}
      </div>

      {/* Difficulty + Template row (F-15: no defaults, show placeholders) */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Difficulty *</Label>
          <Select
            value={form.difficulty || undefined}
            onValueChange={(v) => updateField("difficulty", v)}
          >
            <SelectTrigger className={validationErrors.difficulty ? "border-destructive" : ""}>
              <SelectValue placeholder="Select difficulty..." />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(COMPLEXITY_LEVELS).map(([key, val]) => (
                <SelectItem key={key} value={key}>
                  {val.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {fieldError("difficulty")}
        </div>

        <div>
          <Label>Template Type *</Label>
          <Select
            value={form.templateType || undefined}
            onValueChange={(v) => updateField("templateType", v)}
          >
            <SelectTrigger className={validationErrors.templateType ? "border-destructive" : ""}>
              <SelectValue placeholder="Select type..." />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(TEMPLATES).map(([key, val]) => (
                <SelectItem key={key} value={key}>
                  {val.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {fieldError("templateType")}
        </div>
      </div>

      {/* Estimated Read Time (F-15: required) */}
      <div>
        <Label>Estimated Read Time (minutes) *</Label>
        <Input
          type="number"
          min={1}
          value={form.estimatedReadTime}
          onChange={(e) => updateField("estimatedReadTime", e.target.value)}
          placeholder="e.g., 5"
          className={validationErrors.estimatedReadTime ? "border-destructive" : ""}
        />
        {fieldError("estimatedReadTime")}
      </div>

      {/* Action buttons */}
      <div className="flex gap-3">
        <Button
          onClick={handleSubmit}
          disabled={submitting}
          className="flex-1 bg-clevr-dark-navy hover:bg-clevr-deep-teal text-white"
        >
          {submitting ? "Saving..." : articleId ? "Update Article" : "Create Article"}
        </Button>

        {/* F-16: Clear form button (create mode only) */}
        {isCreateMode && (
          <Button
            type="button"
            variant="outline"
            onClick={handleClearForm}
            disabled={submitting}
            className="shrink-0"
          >
            <Trash2 className="h-4 w-4 mr-1" />
            Clear
          </Button>
        )}
      </div>
    </div>
  );
}
