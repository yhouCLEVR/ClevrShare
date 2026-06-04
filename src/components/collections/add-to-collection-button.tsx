import { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { FolderPlus, Check, Plus, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { useSession } from "@/lib/auth-client";

interface AddToCollectionButtonProps {
  articleId: Id<"articles">;
  variant?: "icon" | "button" | "dropdown-item";
}

export function AddToCollectionButton({ articleId, variant = "icon" }: AddToCollectionButtonProps) {
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [loading, setLoading] = useState<string | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0 });

  const { data: session } = useSession();
  const isAuthenticated = !!session;
  const { toast } = useToast();

  const collections = useQuery(api.collections.listMine, isAuthenticated ? {} : "skip");
  const articleCollections = useQuery(
    api.collections.getMyCollectionsForArticle,
    isAuthenticated ? { articleId } : "skip"
  );

  const addArticle = useMutation(api.collections.addArticle);
  const removeArticle = useMutation(api.collections.removeArticle);
  const createCollection = useMutation(api.collections.create);

  const articleCollectionSet = new Set(articleCollections ?? []);

  const updatePosition = useCallback(() => {
    if (!buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const dropdownHeight = 300;
    setDropdownPos({
      top: spaceBelow > dropdownHeight ? rect.bottom + 4 : rect.top - dropdownHeight - 4,
      left: Math.min(Math.max(8, rect.right - 268), window.innerWidth - 268 - 8),
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") closeDropdown();
    }
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: PointerEvent) => {
      const target = e.target as Node;
      if (buttonRef.current?.contains(target) || dropdownRef.current?.contains(target)) return;
      e.stopPropagation();
      closeDropdown();
    };
    document.addEventListener("pointerdown", handler, true);
    return () => document.removeEventListener("pointerdown", handler, true);
  }, [open]);

  useEffect(() => {
    if (creating && inputRef.current) inputRef.current.focus();
  }, [creating]);

  const closeDropdown = () => {
    setOpen(false);
    setCreating(false);
    setNewName("");
  };

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    e.nativeEvent.stopImmediatePropagation();
    if (!open) updatePosition();
    setOpen((prev) => !prev);
    if (open) { setCreating(false); setNewName(""); }
  };

  const handleCollectionClick = async (collectionId: Id<"collections">, collectionName: string, isInCollection: boolean) => {
    setLoading(collectionId);
    try {
      if (isInCollection) {
        await removeArticle({ collectionId, articleId });
        toast({ title: `Removed from "${collectionName}"`, duration: 2000 });
      } else {
        await addArticle({ collectionId, articleId });
        toast({ title: `Added to "${collectionName}"`, duration: 2000 });
      }
    } catch (err) {
      toast({ title: "Error", description: err instanceof Error ? err.message : "Something went wrong", variant: "destructive", duration: 3000 });
    } finally {
      setLoading(null);
    }
  };

  const handleCreateAndAdd = async () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    setLoading("__create__");
    try {
      const newId = await createCollection({ name: trimmed, visibility: "private" });
      await addArticle({ collectionId: newId, articleId });
      toast({ title: `Created "${trimmed}" and added article`, duration: 2000 });
      setCreating(false);
      setNewName("");
    } catch (err) {
      toast({ title: "Error", description: err instanceof Error ? err.message : "Something went wrong", variant: "destructive", duration: 3000 });
    } finally {
      setLoading(null);
    }
  };

  const hasCollections = collections && collections.length > 0;
  const isInAnyCollection = articleCollectionSet.size > 0;

  const dropdown = open ? createPortal(
    <div
      ref={dropdownRef}
      className="fixed min-w-[256px] max-w-[280px] rounded-lg border bg-white shadow-lg z-[100] pointer-events-auto"
      style={{ top: dropdownPos.top, left: dropdownPos.left }}
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="border-b px-4 py-2.5">
        <h3 className="text-sm font-semibold text-clevr-dark-navy">Save to Collection</h3>
      </div>
      <div className="max-h-52 overflow-y-auto py-1">
        {!collections ? (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="h-4 w-4 animate-spin text-clevr-cool-gray" />
          </div>
        ) : !hasCollections && !creating ? (
          <div className="px-4 py-3 text-sm text-clevr-cool-gray">No collections yet. Create one below.</div>
        ) : (
          collections.map((collection) => {
            const isIn = articleCollectionSet.has(collection._id);
            const isLoading = loading === collection._id;
            return (
              <button
                type="button"
                key={collection._id}
                onClick={(e) => { e.stopPropagation(); handleCollectionClick(collection._id, collection.name, isIn); }}
                disabled={isLoading}
                className="flex w-full items-center justify-between px-4 py-2 text-left text-sm hover:bg-clevr-light-gray transition-colors disabled:opacity-50 cursor-pointer"
              >
                <span className="truncate pr-2 text-clevr-dark-navy">{collection.name}</span>
                {isLoading ? <Loader2 className="h-4 w-4 shrink-0 animate-spin text-clevr-cool-gray" />
                  : isIn ? <Check className="h-4 w-4 shrink-0 text-clevr-medium-teal" />
                  : null}
              </button>
            );
          })
        )}
      </div>
      <div className="border-t">
        {creating ? (
          <div className="flex items-center gap-2 px-3 py-2.5">
            <input
              ref={inputRef}
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handleCreateAndAdd(); e.stopPropagation(); }}
              placeholder="Collection name"
              className="flex-1 rounded-md border px-2 py-1 text-sm outline-none focus:border-clevr-medium-teal"
            />
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); handleCreateAndAdd(); }}
              disabled={!newName.trim() || loading === "__create__"}
              className="rounded-md bg-clevr-dark-navy px-2.5 py-1 text-xs font-medium text-white hover:bg-clevr-deep-teal disabled:opacity-50 transition-colors cursor-pointer"
            >
              {loading === "__create__" ? <Loader2 className="h-3 w-3 animate-spin" /> : "Add"}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setCreating(true); }}
            className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-clevr-medium-teal hover:bg-clevr-light-gray transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Create new collection
          </button>
        )}
      </div>
    </div>,
    document.body
  ) : null;

  if (variant === "dropdown-item") {
    return (
      <>
        <button ref={buttonRef} type="button" onClick={handleToggle}
          className={cn("relative flex w-full cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground", isInAnyCollection && "text-clevr-medium-teal")}
        >
          <FolderPlus className={cn("h-4 w-4", isInAnyCollection && "fill-clevr-medium-teal/20")} />
          Save to collection
        </button>
        {dropdown}
      </>
    );
  }

  if (variant === "button") {
    return (
      <>
        <Button ref={buttonRef} variant="outline" size="sm" onClick={handleToggle}
          className={isInAnyCollection ? "text-clevr-medium-teal border-clevr-medium-teal hover:bg-clevr-medium-teal/10" : ""}
        >
          <FolderPlus className={cn("h-3.5 w-3.5", isInAnyCollection && "fill-clevr-medium-teal/20")} />
        </Button>
        {dropdown}
      </>
    );
  }

  return (
    <>
      <button ref={buttonRef} onClick={handleToggle}
        className={cn("inline-flex items-center justify-center rounded-full transition-all h-7 w-7",
          isInAnyCollection ? "bg-clevr-medium-teal/10 text-clevr-medium-teal hover:bg-clevr-medium-teal/20" : "bg-white/80 text-clevr-cool-gray hover:text-clevr-medium-teal hover:bg-white")}
        title="Save to collection"
      >
        <FolderPlus className={cn("h-4 w-4", isInAnyCollection && "fill-clevr-medium-teal/20")} />
      </button>
      {dropdown}
    </>
  );
}
