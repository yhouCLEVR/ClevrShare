import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id, Doc } from "@/convex/_generated/dataModel";

type UserSummary = {
  _id: Id<"users">;
  name?: string;
  email?: string;
  roles?: Doc<"users">["roles"];
  teamId?: Id<"teams">;
  curatorDomainIds?: Id<"domains">[];
};

type TeamWithManagers = Doc<"teams"> & {
  managers: { _id: Id<"users">; name?: string; email?: string }[];
};
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";

const ALL_ROLES = ["employee", "contentCreator", "manager", "admin"] as const;
type Role = (typeof ALL_ROLES)[number];

export const Route = createFileRoute("/_app/admin/users")({ component: AdminUsersPage });

function AdminUsersPage() {
  const currentUser = useQuery(api.users.getCurrentUser);
  const allUsers = useQuery(api.users.getAllUsers);
  const teams = useQuery(api.teams.list);
  const domains = useQuery(api.domains.list);
  const updateRoles = useMutation(api.users.updateUserRoles);
  const assignTeam = useMutation(api.users.assignUserToTeam);
  const assignCuratorDomains = useMutation(api.users.assignCuratorDomains);
  const { toast } = useToast();

  const [editingUser, setEditingUser] = useState<NonNullable<typeof allUsers>[number] | null>(null);
  const [selectedRoles, setSelectedRoles] = useState<Role[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<string>("");
  const [selectedCuratorDomainIds, setSelectedCuratorDomainIds] = useState<Id<"domains">[]>([]);

  if (currentUser === undefined) return <div className="p-8 text-center text-muted-foreground">Loading...</div>;
  if (!currentUser || !(currentUser.roles ?? []).includes("admin")) {
    return <div className="p-8 text-center"><h1 className="text-2xl font-bold text-destructive">Access Denied</h1></div>;
  }

  const openEdit = (u: NonNullable<typeof allUsers>[number]) => {
    setEditingUser(u);
    setSelectedRoles([...(u.roles ?? [])] as Role[]);
    setSelectedTeamId(u.teamId ?? "none");
    setSelectedCuratorDomainIds([...(u.curatorDomainIds ?? [])]);
  };

  const toggleRole = (role: Role) => {
    setSelectedRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const toggleCuratorDomain = (domainId: Id<"domains">) => {
    setSelectedCuratorDomainIds((prev) =>
      prev.includes(domainId) ? prev.filter((id) => id !== domainId) : [...prev, domainId]
    );
  };

  const handleSave = async () => {
    if (!editingUser) return;
    try {
      await updateRoles({ userId: editingUser._id, roles: selectedRoles });
      const teamId = selectedTeamId === "none" ? undefined : (selectedTeamId as Id<"teams">);
      await assignTeam({ userId: editingUser._id, teamId });
      if (selectedRoles.includes("contentCreator")) {
        await assignCuratorDomains({ userId: editingUser._id, curatorDomainIds: selectedCuratorDomainIds });
      }
      toast({ title: "User updated" });
      setEditingUser(null);
    } catch (e) {
      toast({ title: "Error", description: String(e), variant: "destructive" });
    }
  };

  const teamName = (teamId?: Id<"teams">) => {
    if (!teamId || !teams) return "-";
    const team = teams.find((t: TeamWithManagers) => t._id === teamId);
    return team?.name ?? "-";
  };

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">Users</h1>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Roles</TableHead>
            <TableHead>Team</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {allUsers?.map((u) => (
            <TableRow key={u._id}>
              <TableCell className="font-medium">{u.name || "-"}</TableCell>
              <TableCell>{u.email}</TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-1">
                  {(u.roles ?? []).map((r) => (
                    <Badge key={r} variant="outline">{r}</Badge>
                  ))}
                </div>
              </TableCell>
              <TableCell>{teamName(u.teamId ?? undefined)}</TableCell>
              <TableCell className="text-right">
                <Button variant="outline" size="sm" onClick={() => openEdit(u)}>
                  Edit
                </Button>
              </TableCell>
            </TableRow>
          ))}
          {allUsers?.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                No users found.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      <Dialog open={!!editingUser} onOpenChange={(open) => { if (!open) setEditingUser(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit User: {editingUser?.name || editingUser?.email}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Roles</Label>
              <div className="mt-2 space-y-1">
                {ALL_ROLES.map((role) => (
                  <label key={role} className="flex items-center gap-2 p-1 rounded hover:bg-muted cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedRoles.includes(role)}
                      onChange={() => toggleRole(role)}
                      className="rounded"
                    />
                    <span className="text-sm">{role}</span>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <Label>Team</Label>
              <Select value={selectedTeamId} onValueChange={setSelectedTeamId}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select team" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No team</SelectItem>
                  {teams?.map((t: TeamWithManagers) => (
                    <SelectItem key={t._id} value={t._id}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {selectedRoles.includes("contentCreator") && (
              <div>
                <Label>Curator Domains</Label>
                <p className="text-xs text-muted-foreground mb-1">
                  Domains this content creator can publish to
                </p>
                <div className="mt-1 space-y-1 max-h-40 overflow-y-auto">
                  <label className="flex items-center gap-2 p-1 rounded hover:bg-muted cursor-pointer border-b pb-1 mb-1">
                    <input
                      type="checkbox"
                      checked={domains !== undefined && domains.length > 0 && selectedCuratorDomainIds.length === domains.length}
                      onChange={() => {
                        if (!domains) return;
                        if (selectedCuratorDomainIds.length === domains.length) {
                          setSelectedCuratorDomainIds([]);
                        } else {
                          setSelectedCuratorDomainIds(domains.map((d) => d._id));
                        }
                      }}
                      className="rounded"
                    />
                    <span className="text-sm font-medium">Select All</span>
                  </label>
                  {domains?.map((d) => (
                    <label key={d._id} className="flex items-center gap-2 p-1 rounded hover:bg-muted cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedCuratorDomainIds.includes(d._id)}
                        onChange={() => toggleCuratorDomain(d._id)}
                        className="rounded"
                      />
                      <span className="text-sm">{d.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
            <Button onClick={handleSave} className="w-full">
              Save Changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
