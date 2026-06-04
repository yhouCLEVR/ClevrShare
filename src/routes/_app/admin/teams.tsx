import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id, Doc } from "@/convex/_generated/dataModel";

type TeamWithManagers = Doc<"teams"> & {
  managers: { _id: Id<"users">; name?: string; email?: string }[];
};
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

export const Route = createFileRoute("/_app/admin/teams")({ component: AdminTeamsPage });

function AdminTeamsPage() {
  const user = useQuery(api.users.getCurrentUser);
  const teams = useQuery(api.teams.list);
  const allUsers = useQuery(api.users.getAllUsers);
  const createTeam = useMutation(api.teams.create);
  const updateTeam = useMutation(api.teams.update);
  const removeTeam = useMutation(api.teams.remove);
  const { toast } = useToast();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<Id<"teams"> | null>(null);
  const [name, setName] = useState("");
  const [selectedManagers, setSelectedManagers] = useState<Id<"users">[]>([]);
  const [membersTeamId, setMembersTeamId] = useState<Id<"teams"> | null>(null);

  const members = useQuery(
    api.teams.getMembers,
    membersTeamId ? { teamId: membersTeamId } : "skip"
  );

  if (user === undefined) return <div className="p-8 text-center text-muted-foreground">Loading...</div>;
  if (!user || !(user.roles ?? []).includes("admin")) {
    return <div className="p-8 text-center"><h1 className="text-2xl font-bold text-destructive">Access Denied</h1></div>;
  }

  const openCreate = () => {
    setEditingId(null);
    setName("");
    setSelectedManagers([]);
    setDialogOpen(true);
  };

  const openEdit = (team: TeamWithManagers) => {
    setEditingId(team._id);
    setName(team.name);
    setSelectedManagers(team.managerIds);
    setDialogOpen(true);
  };

  const toggleManager = (userId: Id<"users">) => {
    setSelectedManagers((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleSubmit = async () => {
    try {
      if (editingId) {
        await updateTeam({ id: editingId, name, managerIds: selectedManagers });
        toast({ title: "Team updated" });
      } else {
        await createTeam({ name, managerIds: selectedManagers });
        toast({ title: "Team created" });
      }
      setDialogOpen(false);
    } catch (e) {
      toast({ title: "Error", description: String(e), variant: "destructive" });
    }
  };

  const handleDelete = async (id: Id<"teams">) => {
    try {
      await removeTeam({ id });
      if (membersTeamId === id) setMembersTeamId(null);
      toast({ title: "Team deleted" });
    } catch (e) {
      toast({ title: "Error", description: String(e), variant: "destructive" });
    }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Teams</h1>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreate}>Add Team</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit Team" : "Add Team"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Team Name</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <Label>Managers</Label>
                <div className="mt-2 max-h-48 overflow-y-auto border rounded-md p-2 space-y-1">
                  {allUsers?.map((u) => (
                    <label
                      key={u._id}
                      className="flex items-center gap-2 p-1 rounded hover:bg-muted cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedManagers.includes(u._id)}
                        onChange={() => toggleManager(u._id)}
                        className="rounded"
                      />
                      <span className="text-sm">{u.name || u.email}</span>
                    </label>
                  ))}
                  {(!allUsers || allUsers.length === 0) && (
                    <p className="text-sm text-muted-foreground p-1">No users found</p>
                  )}
                </div>
              </div>
              <Button onClick={handleSubmit} className="w-full">
                {editingId ? "Save Changes" : "Create Team"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Managers</TableHead>
            <TableHead>Members</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {teams?.map((team: TeamWithManagers) => (
            <TableRow key={team._id}>
              <TableCell className="font-medium">{team.name}</TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-1">
                  {team.managers.map((m: { _id: Id<"users">; name?: string; email?: string }) => (
                    <Badge key={m._id} variant="secondary">
                      {m.name || m.email}
                    </Badge>
                  ))}
                  {team.managers.length === 0 && (
                    <span className="text-muted-foreground text-sm">None</span>
                  )}
                </div>
              </TableCell>
              <TableCell>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setMembersTeamId(membersTeamId === team._id ? null : team._id)}
                >
                  {membersTeamId === team._id ? "Hide" : "View"}
                </Button>
              </TableCell>
              <TableCell className="text-right space-x-2">
                <Button variant="outline" size="sm" onClick={() => openEdit(team)}>
                  Edit
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" size="sm">Delete</Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete &quot;{team.name}&quot;?</AlertDialogTitle>
                      <AlertDialogDescription>
                        All users in this team will be unassigned. This cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={() => handleDelete(team._id)}>
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </TableCell>
            </TableRow>
          ))}
          {teams?.length === 0 && (
            <TableRow>
              <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                No teams yet. Create one to get started.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      {membersTeamId && (
        <div className="border rounded-lg p-4">
          <h2 className="text-lg font-semibold mb-3">
            Team Members - {teams?.find((t: TeamWithManagers) => t._id === membersTeamId)?.name}
          </h2>
          {members === undefined ? (
            <p className="text-muted-foreground">Loading...</p>
          ) : members.length === 0 ? (
            <p className="text-muted-foreground">No members in this team.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Roles</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.map((m: Doc<"users">) => (
                  <TableRow key={m._id}>
                    <TableCell>{m.name || "-"}</TableCell>
                    <TableCell>{m.email}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {(m.roles ?? []).map((r: string) => (
                          <Badge key={r} variant="outline">{r}</Badge>
                        ))}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      )}
    </div>
  );
}
