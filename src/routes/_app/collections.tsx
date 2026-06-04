import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import {
  Plus,
  Trash2,
  FolderOpen,
  Lock,
  Globe,
  ShieldCheck,
  ChevronRight,
  X,
  ExternalLink,
  Compass,
  GraduationCap,
  CheckCircle2,
} from "lucide-react";
import { ArticleDetail } from "@/components/articles/article-detail";

const VISIBILITY_CONFIG = {
  private: { label: "Private", icon: Lock, color: "bg-gray-100 text-gray-700" },
  public: { label: "Public", icon: Globe, color: "bg-blue-100 text-blue-700" },
  validated: { label: "Validated", icon: ShieldCheck, color: "bg-green-100 text-green-700" },
} as const;

function formatDate(timestamp: number): string {
  const d = new Date(timestamp);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export const Route = createFileRoute("/_app/collections")({ component: CollectionsPage });

function CollectionsPage() {
  const user = useQuery(api.users.getCurrentUser);
  const collections = useQuery(api.collections.list, {});
  const domains = useQuery(api.domains.list);
  const allUsers = useQuery(api.users.getAllUsers);
  const createCollection = useMutation(api.collections.create);
  const removeCollection = useMutation(api.collections.remove);
  const removeArticle = useMutation(api.collections.removeArticle);
  const promoteToLearningPath = useMutation(api.collections.promoteToLearningPath);
  const { toast } = useToast();

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<"private" | "public" | "validated">("private");
  const [expandedId, setExpandedId] = useState<Id<"collections"> | null>(null);

  // COL-01: Promote dialog state
  const [promoteOpen, setPromoteOpen] = useState(false);
  const [promoteCollectionId, setPromoteCollectionId] = useState<Id<"collections"> | null>(null);
  const [promoteDomainId, setPromoteDomainId] = useState<string>("");
  const [promoting, setPromoting] = useState(false);

  if (user === undefined || collections === undefined) {
    return <div className="p-8 text-center text-muted-foreground">Loading...</div>;
  }

  // Check if user can promote (contentCreator or admin)
  const canPromote =
    user?.roles?.includes("contentCreator") || user?.roles?.includes("admin");

  // F-09: Build user lookup map for showing collection owner info
  const userMap = new Map<string, { name: string; avatarUrl?: string }>();
  if (allUsers) {
    for (const u of allUsers) {
      userMap.set(u._id as string, { name: u.name ?? "Unknown", avatarUrl: undefined });
    }
  }

  const myCollections = collections.filter((c) => c.createdBy === user?._id);
  const discoverCollections = collections.filter((c) => c.createdBy !== user?._id);

  const handleCreate = async () => {
    if (!name.trim()) return;
    try {
      await createCollection({ name: name.trim(), description: description.trim() || undefined, visibility });
      setName("");
      setDescription("");
      setVisibility("private");
      setCreateOpen(false);
      toast({ title: "Collection created" });
    } catch (e: unknown) {
      toast({ title: "Error", description: (e as Error).message, variant: "destructive" });
    }
  };

  const handleDelete = async (id: Id<"collections">) => {
    try {
      await removeCollection({ id });
      if (expandedId === id) setExpandedId(null);
      toast({ title: "Collection deleted" });
    } catch (e: unknown) {
      toast({ title: "Error", description: (e as Error).message, variant: "destructive" });
    }
  };

  const handleRemoveArticle = async (collectionId: Id<"collections">, articleId: Id<"articles">) => {
    try {
      await removeArticle({ collectionId, articleId });
      toast({ title: "Article removed from collection" });
    } catch (e: unknown) {
      toast({ title: "Error", description: (e as Error).message, variant: "destructive" });
    }
  };

  const handlePromote = async () => {
    if (!promoteCollectionId || !promoteDomainId) return;
    setPromoting(true);
    try {
      await promoteToLearningPath({
        collectionId: promoteCollectionId,
        domainId: promoteDomainId as Id<"domains">,
      });
      toast({ title: "Learning path created from collection" });
      setPromoteOpen(false);
      setPromoteCollectionId(null);
      setPromoteDomainId("");
    } catch (e: unknown) {
      toast({ title: "Error", description: (e as Error).message, variant: "destructive" });
    } finally {
      setPromoting(false);
    }
  };

  const openPromoteDialog = (collectionId: Id<"collections">) => {
    setPromoteCollectionId(collectionId);
    setPromoteDomainId("");
    setPromoteOpen(true);
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Collections</h1>
          <p className="text-muted-foreground">Organize articles into themed playlists</p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Create Collection
        </Button>
      </div>

      <Tabs defaultValue="mine">
        <TabsList>
          <TabsTrigger value="mine">
            My Collections
            {myCollections.length > 0 && (
              <span className="ml-1.5 rounded-full bg-clevr-dark-navy/10 px-1.5 py-0.5 text-xs">
                {myCollections.length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="discover">
            <Compass className="h-3.5 w-3.5 mr-1.5" />
            Discover
            {discoverCollections.length > 0 && (
              <span className="ml-1.5 rounded-full bg-clevr-dark-navy/10 px-1.5 py-0.5 text-xs">
                {discoverCollections.length}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="mine" className="mt-4">
          {myCollections.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <FolderOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium">No collections yet</h3>
                <p className="text-muted-foreground mt-1">
                  Create your first collection to organize articles.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {myCollections.map((collection) => (
                <CollectionCard
                  key={collection._id}
                  collection={collection}
                  isOwner={true}
                  canPromote={canPromote}
                  isExpanded={expandedId === collection._id}
                  onToggle={() => setExpandedId(expandedId === collection._id ? null : collection._id)}
                  onDelete={handleDelete}
                  onRemoveArticle={handleRemoveArticle}
                  onPromote={openPromoteDialog}
                  userMap={userMap}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="discover" className="mt-4">
          {discoverCollections.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Compass className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium">No public collections yet</h3>
                <p className="text-muted-foreground mt-1">
                  When others share their collections publicly, they will appear here.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {discoverCollections.map((collection) => (
                <CollectionCard
                  key={collection._id}
                  collection={collection}
                  isOwner={false}
                  canPromote={canPromote}
                  isExpanded={expandedId === collection._id}
                  onToggle={() => setExpandedId(expandedId === collection._id ? null : collection._id)}
                  onDelete={handleDelete}
                  onRemoveArticle={handleRemoveArticle}
                  onPromote={openPromoteDialog}
                  userMap={userMap}
                />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Create dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Collection</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Name</label>
              <Input
                value={name}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setName(e.target.value)}
                placeholder="e.g. React Best Practices"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Description</label>
              <Textarea
                value={description}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setDescription(e.target.value)}
                placeholder="What is this collection about?"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Visibility</label>
              <Select value={visibility} onValueChange={(v: string) => setVisibility(v as "private" | "public" | "validated")}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="private">Private - Only you</SelectItem>
                  <SelectItem value="public">Public - Everyone</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleCreate} disabled={!name.trim()} className="w-full">
              Create
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* COL-01: Promote to Learning Path dialog */}
      <Dialog open={promoteOpen} onOpenChange={setPromoteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-clevr-medium-teal" />
              Promote to Learning Path
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              This will create a new learning path (in draft status) with all articles from this collection.
              The original collection will remain intact.
            </p>
            <div>
              <label className="text-sm font-medium">Select Domain</label>
              <Select value={promoteDomainId} onValueChange={setPromoteDomainId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a domain..." />
                </SelectTrigger>
                <SelectContent>
                  {domains?.map((d: { _id: string; name: string }) => (
                    <SelectItem key={d._id} value={d._id}>
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              onClick={handlePromote}
              disabled={!promoteDomainId || promoting}
              className="w-full bg-clevr-deep-teal hover:bg-clevr-dark-navy"
            >
              {promoting ? "Creating..." : "Create Learning Path"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CollectionCard({
  collection,
  isOwner,
  canPromote,
  isExpanded,
  onToggle,
  onDelete,
  onRemoveArticle,
  onPromote,
  userMap,
}: {
  collection: { _id: Id<"collections">; name: string; description?: string; visibility: "private" | "public" | "validated"; validatedBy?: Id<"users">; createdAt: number; createdBy: Id<"users"> };
  isOwner: boolean;
  canPromote?: boolean;
  isExpanded: boolean;
  onToggle: () => void;
  onDelete: (id: Id<"collections">) => void;
  onRemoveArticle: (collectionId: Id<"collections">, articleId: Id<"articles">) => void;
  onPromote: (collectionId: Id<"collections">) => void;
  userMap: Map<string, { name: string; avatarUrl?: string }>;
}) {
  const vis = VISIBILITY_CONFIG[collection.visibility];
  const VisIcon = vis.icon;

  // F-09: Resolve owner and validator names
  const ownerInfo = userMap.get(collection.createdBy as string);
  const validatorInfo = collection.validatedBy
    ? userMap.get(collection.validatedBy as string)
    : undefined;

  return (
    <Card>
      <CardHeader className="cursor-pointer" onClick={onToggle}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ChevronRight
              className={`h-4 w-4 transition-transform ${isExpanded ? "rotate-90" : ""}`}
            />
            <div>
              <CardTitle className="text-lg">{collection.name}</CardTitle>
              {collection.description && (
                <CardDescription>{collection.description}</CardDescription>
              )}
              {/* F-09: Show collection owner */}
              <div className="flex items-center gap-2 mt-1">
                {ownerInfo && (
                  <span className="text-xs text-muted-foreground">
                    by {ownerInfo.name}
                  </span>
                )}
                {collection.visibility === "validated" && validatorInfo && (
                  <Badge variant="outline" className="text-xs border-green-500 text-green-600">
                    <ShieldCheck className="h-3 w-3 mr-1" />
                    Validated by {validatorInfo.name}
                  </Badge>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className={vis.color}>
              <VisIcon className="h-3 w-3 mr-1" />
              {vis.label}
            </Badge>
            <span className="text-xs text-muted-foreground">
              {formatDate(collection.createdAt)}
            </span>
            {/* COL-01: Promote to Learning Path button */}
            {canPromote && (
              <Button
                variant="ghost"
                size="sm"
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  onPromote(collection._id);
                }}
                title="Promote to Learning Path"
              >
                <GraduationCap className="h-4 w-4 text-clevr-medium-teal" />
              </Button>
            )}
            {isOwner && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e: React.MouseEvent) => e.stopPropagation()}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete collection?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will permanently delete &quot;{collection.name}&quot; and remove all article associations.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={() => onDelete(collection._id)}>
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </div>
      </CardHeader>
      {isExpanded && (
        <ExpandedCollection
          collectionId={collection._id}
          isOwner={isOwner}
          onRemoveArticle={onRemoveArticle}
        />
      )}
    </Card>
  );
}

function ExpandedCollection({
  collectionId,
  isOwner,
  onRemoveArticle,
}: {
  collectionId: Id<"collections">;
  isOwner: boolean;
  onRemoveArticle: (collectionId: Id<"collections">, articleId: Id<"articles">) => void;
}) {
  const data = useQuery(api.collections.getById, { id: collectionId });
  const myInteractions = useQuery(api.interactions.listMyInteractions);
  const [selectedArticleId, setSelectedArticleId] = useState<Id<"articles"> | null>(null);

  if (data === undefined) {
    return (
      <CardContent>
        <p className="text-sm text-muted-foreground">Loading articles...</p>
      </CardContent>
    );
  }

  if (!data || data.articles.length === 0) {
    return (
      <CardContent>
        <p className="text-sm text-muted-foreground">No articles in this collection yet.</p>
      </CardContent>
    );
  }

  // Build a set of article IDs that have been read (markedAsRead or fully engaged)
  const readArticleIds = new Set<string>();
  if (myInteractions) {
    for (const interaction of myInteractions) {
      if (
        interaction.markedAsRead ||
        interaction.engagementLevel === "full"
      ) {
        readArticleIds.add(interaction.articleId as string);
      }
    }
  }

  return (
    <CardContent>
      <div className="space-y-2">
        {data.articles.map((article) => {
          const isRead = readArticleIds.has(article._id as string);
          return (
            <div
              key={article._id}
              onClick={() => setSelectedArticleId(article._id)}
              className={`flex items-center justify-between p-3 rounded-md border cursor-pointer hover:bg-muted/50 transition-colors ${
                isRead ? "bg-muted/20 opacity-75" : "bg-muted/30"
              }`}
            >
              <div className="flex items-center gap-2 flex-1 min-w-0">
                {isRead && (
                  <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className={`font-medium text-sm truncate ${isRead ? "text-muted-foreground" : ""}`}>
                    {article.title}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="outline" className="text-xs">
                      {article.difficulty}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {article.estimatedReadTime} min read
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1 ml-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e: React.MouseEvent) => {
                    e.stopPropagation();
                    window.open(article.url, "_blank");
                  }}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </Button>
                {isOwner && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e: React.MouseEvent) => {
                      e.stopPropagation();
                      onRemoveArticle(collectionId, article._id);
                    }}
                  >
                    <X className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* F-08: Article detail modal */}
      <ArticleDetail
        articleId={selectedArticleId}
        onClose={() => setSelectedArticleId(null)}
      />
    </CardContent>
  );
}
