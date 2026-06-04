import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id, Doc } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";

export const Route = createFileRoute("/_app/admin/domains")({ component: AdminDomainsPage });

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

type FormData = {
  name: string;
  slug: string;
  icon: string;
  color: string;
  description: string;
};

const emptyForm: FormData = { name: "", slug: "", icon: "", color: "#94B8BF", description: "" };

function AdminDomainsPage() {
  const user = useQuery(api.users.getCurrentUser);
  const domains = useQuery(api.domains.list);
  const createDomain = useMutation(api.domains.create);
  const updateDomain = useMutation(api.domains.update);
  const removeDomain = useMutation(api.domains.remove);
  const { toast } = useToast();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<Id<"domains"> | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm);

  if (user === undefined) return <div className="p-8 text-center text-muted-foreground">Loading...</div>;
  if (!user || !(user.roles ?? []).includes("admin")) {
    return <div className="p-8 text-center"><h1 className="text-2xl font-bold text-destructive">Access Denied</h1></div>;
  }

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (domain: NonNullable<typeof domains>[number]) => {
    setEditingId(domain._id);
    setForm({
      name: domain.name,
      slug: domain.slug,
      icon: domain.icon ?? "",
      color: domain.color ?? "#94B8BF",
      description: domain.description ?? "",
    });
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    try {
      if (editingId) {
        await updateDomain({
          id: editingId,
          name: form.name,
          slug: form.slug,
          icon: form.icon || undefined,
          color: form.color || undefined,
          description: form.description || undefined,
        });
        toast({ title: "Domain updated" });
      } else {
        await createDomain({
          name: form.name,
          slug: form.slug,
          icon: form.icon || undefined,
          color: form.color || undefined,
          description: form.description || undefined,
        });
        toast({ title: "Domain created" });
      }
      setDialogOpen(false);
    } catch (e) {
      toast({ title: "Error", description: String(e), variant: "destructive" });
    }
  };

  const handleToggle = async (domain: NonNullable<typeof domains>[number]) => {
    try {
      await updateDomain({ id: domain._id, isActive: !(domain.isActive ?? true) });
    } catch (e) {
      toast({ title: "Error", description: String(e), variant: "destructive" });
    }
  };

  const handleDelete = async (id: Id<"domains">) => {
    try {
      await removeDomain({ id });
      toast({ title: "Domain deleted" });
    } catch (e) {
      toast({ title: "Error", description: String(e), variant: "destructive" });
    }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Domains</h1>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreate}>Add Domain</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit Domain" : "Add Domain"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Name</Label>
                <Input
                  value={form.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setForm((f) => ({
                      ...f,
                      name,
                      slug: editingId ? f.slug : slugify(name),
                    }));
                  }}
                />
              </div>
              <div>
                <Label>Slug</Label>
                <Input value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} />
              </div>
              <div>
                <Label>Icon (Lucide name)</Label>
                <Input value={form.icon} onChange={(e) => setForm((f) => ({ ...f, icon: e.target.value }))} placeholder="e.g. Code, Brain" />
              </div>
              <div>
                <Label>Color</Label>
                <div className="flex items-center gap-2">
                  <Input
                    type="color"
                    value={form.color}
                    onChange={(e) => setForm((f) => ({ ...f, color: e.target.value }))}
                    className="w-12 h-10 p-1"
                  />
                  <Input value={form.color} onChange={(e) => setForm((f) => ({ ...f, color: e.target.value }))} className="flex-1" />
                </div>
              </div>
              <div>
                <Label>Description</Label>
                <Textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <Button onClick={handleSubmit} className="w-full">
                {editingId ? "Save Changes" : "Create Domain"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Color</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Slug</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {domains?.map((domain: Doc<"domains">) => (
            <TableRow key={domain._id}>
              <TableCell>
                <div
                  className="w-6 h-6 rounded-full border"
                  style={{ backgroundColor: domain.color ?? "#ccc" }}
                />
              </TableCell>
              <TableCell className="font-medium">{domain.name}</TableCell>
              <TableCell className="text-muted-foreground">{domain.slug}</TableCell>
              <TableCell>
                <Badge
                  variant={(domain.isActive ?? true) ? "default" : "secondary"}
                  className="cursor-pointer"
                  onClick={() => handleToggle(domain)}
                >
                  {(domain.isActive ?? true) ? "Active" : "Inactive"}
                </Badge>
              </TableCell>
              <TableCell className="text-right space-x-2">
                <Button variant="outline" size="sm" onClick={() => openEdit(domain)}>
                  Edit
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" size="sm">Delete</Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete &quot;{domain.name}&quot;?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This action cannot be undone. Articles referencing this domain may be affected.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={() => handleDelete(domain._id)}>
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </TableCell>
            </TableRow>
          ))}
          {domains?.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                No domains yet. Use &quot;Seed Data&quot; on the admin overview or add one manually.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
