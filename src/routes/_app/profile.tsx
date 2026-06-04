import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BadgeDisplay } from "@/components/gamification/badge-display";
import { StreakIndicator } from "@/components/gamification/streak-indicator";
import { BADGES, ENGAGEMENT_LEVELS } from "@/lib/constants";
import {
  User,
  Mail,
  BookOpen,
  Clock,
  Flame,
  Award,
  Settings,
  Save,
  CheckCircle,
  GraduationCap,
  Bell,
  BellOff,
  Lock,
  Star,
  Hash,
  Plus,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

type Difficulty = "beginner" | "intermediate" | "expert";
type DigestFrequency = "daily" | "weekly" | "none";
type DomainDifficulty = { domainId: string; difficulty: Difficulty };

function ProfileSkeleton() {
  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-pulse">
      <div className="h-32 bg-clevr-light-gray rounded-lg" />
      <div className="h-48 bg-clevr-light-gray rounded-lg" />
      <div className="h-64 bg-clevr-light-gray rounded-lg" />
      <div className="h-64 bg-clevr-light-gray rounded-lg" />
    </div>
  );
}

export const Route = createFileRoute("/_app/profile")({ component: ProfilePage });

function ProfilePage() {
  const user = useQuery(api.users.getCurrentUser);
  const domains = useQuery(api.domains.list);
  const jobFunctions = useQuery(api.jobFunctions.list);
  const interactions = useQuery(
    api.interactions.listMyInteractions,
    user ? {} : "skip"
  );
  const userBadges = useQuery(
    api.gamification.getUserBadges,
    user ? {} : "skip"
  );
  // PRF-02: Badge progress query
  const badgeProgress = useQuery(
    api.gamification.getBadgeProgress,
    user ? {} : "skip"
  );
  const learningPathSummary = useQuery(
    api.learningPathProgress.getUserPathSummary,
    user ? {} : "skip"
  );
  const subscriptions = useQuery(
    api.subscriptions.getUserSubscriptions,
    user ? {} : "skip"
  );
  const unsubscribe = useMutation(api.subscriptions.unsubscribe);
  const subscribe = useMutation(api.subscriptions.subscribe);
  const availableTargets = useQuery(
    api.subscriptions.getAvailableTargets,
    user ? {} : "skip"
  );
  const { toast } = useToast();
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [addType, setAddType] = useState<"domain" | "learningPath">("domain");
  const [addTargetId, setAddTargetId] = useState("");
  const [addInApp, setAddInApp] = useState(true);
  const [addEmail, setAddEmail] = useState(false);
  const updateProfile = useMutation(api.users.updateProfile);

  const [name, setName] = useState<string | null>(null);
  const [selectedDomains, setSelectedDomains] = useState<string[] | null>(null);
  const [selectedJobFunctions, setSelectedJobFunctions] = useState<
    string[] | null
  >(null);
  const [difficulty, setDifficulty] = useState<Difficulty | null>(null);
  // PRF-01: Per-domain difficulty preferences
  const [domainDifficulties, setDomainDifficulties] = useState<DomainDifficulty[] | null>(null);
  const [digestFrequency, setDigestFrequency] =
    useState<DigestFrequency | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Compute display values (local edits take precedence)
  const displayName = name ?? user?.name ?? "";
  const displayDomains =
    selectedDomains ?? user?.interestDomainIds ?? [];
  const displayJobFunctions =
    selectedJobFunctions ?? user?.jobFunctionIds ?? [];
  const displayDifficulty =
    difficulty ?? user?.preferredDifficulty ?? "intermediate";
  // PRF-01: Compute display domain difficulties
  const displayDomainDifficulties: DomainDifficulty[] =
    domainDifficulties ?? (user?.domainDifficulties as DomainDifficulty[] | undefined) ?? [];
  const displayDigest =
    digestFrequency ?? user?.emailDigestFrequency ?? "weekly";

  // Compute reading stats from interactions
  const stats = useMemo(() => {
    if (!interactions || !Array.isArray(interactions)) {
      return { totalRead: 0, readingTime: 0, breakdown: {} as Record<string, number> };
    }
    let totalRead = 0;
    let readingTime = 0;
    const breakdown: Record<string, number> = {};
    for (const i of interactions) {
      if (i.engagementLevel && i.engagementLevel !== "none") {
        totalRead++;
      }
      readingTime += i.readingTimeCredit ?? 0;
      const level = i.engagementLevel ?? "none";
      breakdown[level] = (breakdown[level] ?? 0) + 1;
    }
    return { totalRead, readingTime, breakdown };
  }, [interactions]);

  // Build badge list merging all BADGES with earned data
  const allBadges = useMemo(() => {
    const earnedMap = new Map<string, number>();
    if (userBadges && Array.isArray(userBadges)) {
      for (const ub of userBadges) {
        earnedMap.set(ub.badgeId, ub.earnedAt);
      }
    }
    return Object.entries(BADGES).map(([id, b]) => ({
      badgeId: id,
      label: b.label,
      description: b.description,
      icon: b.icon,
      earnedAt: earnedMap.get(id),
    }));
  }, [userBadges]);

  const hasChanges =
    name !== null ||
    selectedDomains !== null ||
    selectedJobFunctions !== null ||
    difficulty !== null ||
    domainDifficulties !== null ||
    digestFrequency !== null;

  async function handleSave() {
    setSaving(true);
    setSaved(false);
    try {
      await updateProfile({
        ...(name !== null ? { name } : {}),
        ...(selectedDomains !== null
          ? {
              interestDomainIds: selectedDomains as Id<"domains">[],
            }
          : {}),
        ...(selectedJobFunctions !== null
          ? {
              jobFunctionIds:
                selectedJobFunctions as Id<"jobFunctions">[],
            }
          : {}),
        ...(difficulty !== null ? { preferredDifficulty: difficulty } : {}),
        ...(domainDifficulties !== null
          ? {
              domainDifficulties: domainDifficulties.map((dd) => ({
                domainId: dd.domainId as Id<"domains">,
                difficulty: dd.difficulty,
              })),
            }
          : {}),
        ...(digestFrequency !== null
          ? { emailDigestFrequency: digestFrequency }
          : {}),
      });
      // Reset local state
      setName(null);
      setSelectedDomains(null);
      setSelectedJobFunctions(null);
      setDifficulty(null);
      setDomainDifficulties(null);
      setDigestFrequency(null);
      setSaved(true);
      toast({ title: "Profile saved successfully" });
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      toast({
        title: "Failed to save profile",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleChannelToggle(
    sub: { targetType: string; targetId: string; channels: string[] },
    channel: "inApp" | "email",
    enabled: boolean
  ) {
    const newChannels = enabled
      ? [...sub.channels.filter((c) => c !== channel), channel]
      : sub.channels.filter((c) => c !== channel);
    if (newChannels.length === 0) {
      toast({
        title: "At least one channel required",
        description: "You must keep at least one notification channel enabled.",
        variant: "destructive",
      });
      return;
    }
    try {
      await subscribe({
        targetType: sub.targetType as "domain" | "learningPath",
        targetId: sub.targetId,
        channels: newChannels as ("inApp" | "email")[],
      });
      toast({ title: "Subscription updated" });
    } catch (err) {
      toast({
        title: "Failed to update subscription",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    }
  }

  async function handleAddSubscription() {
    if (!addTargetId) return;
    const channels: ("inApp" | "email")[] = [];
    if (addInApp) channels.push("inApp");
    if (addEmail) channels.push("email");
    if (channels.length === 0) {
      toast({
        title: "Select at least one channel",
        variant: "destructive",
      });
      return;
    }
    try {
      await subscribe({
        targetType: addType,
        targetId: addTargetId,
        channels,
      });
      toast({ title: "Subscribed successfully" });
      setAddDialogOpen(false);
      setAddTargetId("");
      setAddInApp(true);
      setAddEmail(false);
    } catch (err) {
      toast({
        title: "Failed to subscribe",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    }
  }

  async function handleUnsubscribe(sub: { targetType: string; targetId: string; targetName: string }) {
    try {
      await unsubscribe({
        targetType: sub.targetType as "domain" | "learningPath",
        targetId: sub.targetId,
      });
      toast({ title: `Unsubscribed from ${sub.targetName}` });
    } catch (err) {
      toast({
        title: "Failed to unsubscribe",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    }
  }

  if (user === undefined) return <ProfileSkeleton />;
  if (user === null) {
    return (
      <div className="max-w-3xl mx-auto text-center py-16">
        <p className="text-body text-muted-foreground">
          Please sign in to view your profile.
        </p>
      </div>
    );
  }

  // Find team name
  const teamName = user.teamId ? "Team" : undefined;

  // Role labels
  const roleLabels: Record<string, string> = {
    employee: "Employee",
    contentCreator: "Content Creator",
    manager: "Manager",
    admin: "Admin",
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      {/* Profile Header */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-start gap-4">
            <div className="h-16 w-16 rounded-full bg-clevr-teal-blue/20 flex items-center justify-center flex-shrink-0">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name ?? "User"}
                  className="h-16 w-16 rounded-full object-cover"
                />
              ) : (
                <User className="h-8 w-8 text-clevr-deep-teal" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-heading-lg text-clevr-dark-navy truncate">
                {user.name ?? "User"}
              </h1>
              <div className="flex items-center gap-2 mt-1 text-body-sm text-muted-foreground">
                <Mail className="h-4 w-4" />
                <span className="truncate">{user.email}</span>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-3">
                {user.roles?.map((role: string) => (
                  <Badge key={role} variant="secondary" className="text-tiny">
                    {roleLabels[role] ?? role}
                  </Badge>
                ))}
              </div>
            </div>
            <StreakIndicator
              count={user.streakCount ?? 0}
              className="flex-shrink-0"
            />
          </div>
        </CardContent>
      </Card>

      {/* Reading Stats */}
      <Card>
        <CardHeader>
          <CardTitle className="text-heading-sm flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-clevr-medium-teal" />
            Reading Stats
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="text-center p-3 rounded-lg bg-clevr-light-gray">
              <p className="text-heading-lg text-clevr-dark-navy">
                {stats.totalRead}
              </p>
              <p className="text-tiny text-muted-foreground">Articles Read</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-clevr-light-gray">
              <p className="text-heading-lg text-clevr-dark-navy">
                {Math.round(stats.readingTime)}
              </p>
              <p className="text-tiny text-muted-foreground">Minutes Credited</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-clevr-light-gray">
              <div className="flex items-center justify-center gap-1">
                <Flame className="h-5 w-5 text-orange-500" />
                <p className="text-heading-lg text-clevr-dark-navy">
                  {user.streakCount ?? 0}
                </p>
              </div>
              <p className="text-tiny text-muted-foreground">Day Streak</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-clevr-light-gray">
              <p className="text-heading-lg text-clevr-dark-navy">
                {stats.breakdown.full ?? 0}
              </p>
              <p className="text-tiny text-muted-foreground">Fully Rated</p>
            </div>
          </div>
          {/* Engagement breakdown */}
          <div className="mt-4 flex flex-wrap gap-3">
            {(
              Object.entries(ENGAGEMENT_LEVELS) as [
                string,
                { label: string; color: string }
              ][]
            ).map(([key, level]) => {
              const count = stats.breakdown[key] ?? 0;
              if (key === "champion") return null;
              return (
                <div key={key} className="flex items-center gap-1.5">
                  <div
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: level.color }}
                  />
                  <span className="text-tiny text-muted-foreground">
                    {level.label}: {count}
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Badges with Progress (PRF-02) */}
      <Card>
        <CardHeader>
          <CardTitle className="text-heading-sm flex items-center gap-2">
            <Award className="h-5 w-5 text-clevr-medium-teal" />
            Badges
          </CardTitle>
        </CardHeader>
        <CardContent>
          {badgeProgress && badgeProgress.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {badgeProgress.map((badge: {
                badgeId: string;
                label: string;
                description: string;
                icon: string;
                current: number;
                target: number;
                percent: number;
                earnedAt?: number;
              }) => {
                const earned = badge.earnedAt !== undefined;
                return (
                  <div key={badge.badgeId} className="group relative">
                    <div
                      className={cn(
                        "flex flex-col items-center rounded-lg border bg-white shadow-card p-4 transition-all cursor-default",
                        earned
                          ? "border-clevr-teal-blue/30 hover:shadow-card-hover"
                          : "border-gray-200 opacity-70"
                      )}
                    >
                      <div
                        className={cn(
                          "rounded-full p-2 mb-2",
                          earned ? "bg-clevr-teal-blue/10" : "bg-gray-100"
                        )}
                      >
                        <Star
                          className={cn(
                            "h-8 w-8",
                            earned ? "text-clevr-deep-teal" : "text-clevr-cool-gray"
                          )}
                        />
                      </div>
                      <span
                        className={cn(
                          "text-body-sm font-semibold text-center leading-tight",
                          earned ? "text-clevr-dark-navy" : "text-clevr-cool-gray"
                        )}
                      >
                        {badge.label}
                      </span>
                      {earned ? (
                        <span className="text-tiny text-engagement-full mt-1 font-medium">
                          Earned
                        </span>
                      ) : (
                        <div className="w-full mt-2">
                          <div className="w-full bg-gray-100 rounded-full h-1.5">
                            <div
                              className="h-1.5 rounded-full bg-clevr-medium-teal transition-all"
                              style={{ width: `${badge.percent}%` }}
                            />
                          </div>
                          <span className="text-tiny text-muted-foreground mt-1 block text-center">
                            {badge.current}/{badge.target}
                          </span>
                        </div>
                      )}
                      {!earned && (
                        <div className="absolute top-2 right-2">
                          <Lock className="h-3.5 w-3.5 text-clevr-cool-gray" />
                        </div>
                      )}
                    </div>
                    {/* Hover tooltip */}
                    <div className="absolute left-1/2 -translate-x-1/2 top-full mt-1 z-10 hidden group-hover:block w-48 rounded-md border bg-white p-2 shadow-md">
                      <p className="text-body-sm font-medium text-clevr-dark-navy">
                        {badge.label}
                      </p>
                      <p className="text-tiny text-muted-foreground">
                        {badge.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <BadgeDisplay badges={allBadges} />
          )}
        </CardContent>
      </Card>

      {/* Learning Paths Progress */}
      {learningPathSummary && learningPathSummary.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-heading-sm flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-clevr-medium-teal" />
                Learning Paths
              </CardTitle>
              <Link
                to="/101s"
                className="text-body-sm text-clevr-medium-teal hover:text-clevr-deep-teal font-medium transition-colors"
              >
                Browse all
              </Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {learningPathSummary.map(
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
                  className="block p-3 rounded-lg bg-clevr-light-gray/50 hover:bg-clevr-light-gray transition-colors"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <h4 className="text-body-sm font-medium text-clevr-dark-navy truncate">
                      {path.pathName}
                    </h4>
                    <Badge
                      variant="outline"
                      className="text-tiny shrink-0 ml-2"
                      style={{
                        borderColor: path.domainColor ?? "#B1BEC4",
                        color: path.domainColor ?? "#B1BEC4",
                      }}
                    >
                      {path.domainName}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex-1">
                      <div className="w-full bg-white rounded-full h-2">
                        <div
                          className={`h-2 rounded-full transition-all ${
                            path.completionPercent === 100
                              ? "bg-green-500"
                              : "bg-clevr-medium-teal"
                          }`}
                          style={{ width: `${path.completionPercent}%` }}
                        />
                      </div>
                    </div>
                    <span className="text-tiny text-muted-foreground shrink-0">
                      {path.completedItems}/{path.totalItems}{" "}
                      {path.completionPercent === 100 ? "Complete" : ""}
                    </span>
                  </div>
                </Link>
              )
            )}
          </CardContent>
        </Card>
      )}

      {/* Subscriptions */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-heading-sm flex items-center gap-2">
              <Bell className="h-5 w-5 text-clevr-medium-teal" />
              Subscriptions
            </CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAddDialogOpen(true)}
              className="text-clevr-medium-teal border-clevr-medium-teal/30 hover:bg-clevr-medium-teal/10"
            >
              <Plus className="h-4 w-4 mr-1" />
              Add
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {!subscriptions || subscriptions.length === 0 ? (
            <p className="text-body-sm text-muted-foreground">
              No subscriptions yet. Subscribe to domains on the{" "}
              <Link
                to="/explore"
                className="text-clevr-medium-teal hover:text-clevr-deep-teal font-medium"
              >
                Explore
              </Link>{" "}
              page, browse{" "}
              <Link
                to="/101s"
                className="text-clevr-medium-teal hover:text-clevr-deep-teal font-medium"
              >
                Learning Paths
              </Link>
              , or use the Add button above.
            </p>
          ) : (
            <div className="space-y-4">
              {/* Domain subscriptions */}
              {(() => {
                const domainSubs = subscriptions.filter(
                  (s: { targetType: string }) => s.targetType === "domain"
                );
                if (domainSubs.length === 0) return null;
                return (
                  <div>
                    <p className="text-tiny uppercase tracking-wider text-muted-foreground mb-2 font-medium">
                      Domains
                    </p>
                    <div className="space-y-2">
                      {domainSubs.map(
                        (sub: {
                          _id: string;
                          targetType: string;
                          targetId: string;
                          targetName: string;
                          channels: string[];
                        }) => (
                          <div
                            key={sub._id}
                            className="flex items-center justify-between p-3 rounded-lg bg-clevr-light-gray/50"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <Hash className="h-4 w-4 text-clevr-medium-teal shrink-0" />
                              <span className="text-body-sm font-medium text-clevr-dark-navy truncate">
                                {sub.targetName}
                              </span>
                            </div>
                            <div className="flex items-center gap-4 shrink-0">
                              <label className="flex items-center gap-1.5 cursor-pointer">
                                <Switch
                                  checked={sub.channels.includes("inApp")}
                                  onCheckedChange={(checked) =>
                                    handleChannelToggle(sub, "inApp", checked)
                                  }
                                  className="scale-75"
                                />
                                <span className="text-tiny text-muted-foreground">
                                  In-App
                                </span>
                              </label>
                              <label className="flex items-center gap-1.5 cursor-pointer">
                                <Switch
                                  checked={sub.channels.includes("email")}
                                  onCheckedChange={(checked) =>
                                    handleChannelToggle(sub, "email", checked)
                                  }
                                  className="scale-75"
                                />
                                <span className="text-tiny text-muted-foreground">
                                  Email
                                </span>
                              </label>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleUnsubscribe(sub)}
                                className="text-muted-foreground hover:text-red-500 h-8 w-8 p-0"
                              >
                                <BellOff className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Learning Path subscriptions */}
              {(() => {
                const pathSubs = subscriptions.filter(
                  (s: { targetType: string }) => s.targetType === "learningPath"
                );
                if (pathSubs.length === 0) return null;
                return (
                  <div>
                    <p className="text-tiny uppercase tracking-wider text-muted-foreground mb-2 font-medium">
                      Learning Paths
                    </p>
                    <div className="space-y-2">
                      {pathSubs.map(
                        (sub: {
                          _id: string;
                          targetType: string;
                          targetId: string;
                          targetName: string;
                          channels: string[];
                        }) => (
                          <div
                            key={sub._id}
                            className="flex items-center justify-between p-3 rounded-lg bg-clevr-light-gray/50"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <BookOpen className="h-4 w-4 text-clevr-medium-teal shrink-0" />
                              <span className="text-body-sm font-medium text-clevr-dark-navy truncate">
                                {sub.targetName}
                              </span>
                            </div>
                            <div className="flex items-center gap-4 shrink-0">
                              <label className="flex items-center gap-1.5 cursor-pointer">
                                <Switch
                                  checked={sub.channels.includes("inApp")}
                                  onCheckedChange={(checked) =>
                                    handleChannelToggle(sub, "inApp", checked)
                                  }
                                  className="scale-75"
                                />
                                <span className="text-tiny text-muted-foreground">
                                  In-App
                                </span>
                              </label>
                              <label className="flex items-center gap-1.5 cursor-pointer">
                                <Switch
                                  checked={sub.channels.includes("email")}
                                  onCheckedChange={(checked) =>
                                    handleChannelToggle(sub, "email", checked)
                                  }
                                  className="scale-75"
                                />
                                <span className="text-tiny text-muted-foreground">
                                  Email
                                </span>
                              </label>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleUnsubscribe(sub)}
                                className="text-muted-foreground hover:text-red-500 h-8 w-8 p-0"
                              >
                                <BellOff className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Subscription Dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Subscription</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {/* Type selector */}
            <div className="space-y-2">
              <Label>Type</Label>
              <Select
                value={addType}
                onValueChange={(v) => {
                  setAddType(v as "domain" | "learningPath");
                  setAddTargetId("");
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="domain">Domain</SelectItem>
                  <SelectItem value="learningPath">Learning Path</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Target selector */}
            <div className="space-y-2">
              <Label>
                {addType === "domain" ? "Domain" : "Learning Path"}
              </Label>
              <Select value={addTargetId} onValueChange={setAddTargetId}>
                <SelectTrigger>
                  <SelectValue
                    placeholder={`Select a ${addType === "domain" ? "domain" : "learning path"}...`}
                  />
                </SelectTrigger>
                <SelectContent>
                  {(addType === "domain"
                    ? availableTargets?.domains ?? []
                    : availableTargets?.learningPaths ?? []
                  ).map((item: { _id: string; name: string }) => (
                    <SelectItem key={item._id} value={item._id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Channel selection */}
            <div className="space-y-2">
              <Label>Notification Channels</Label>
              <div className="space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <Switch checked={addInApp} onCheckedChange={setAddInApp} />
                  <span className="text-body-sm">In-App Notifications</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <Switch checked={addEmail} onCheckedChange={setAddEmail} />
                  <span className="text-body-sm">Email Notifications</span>
                </label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setAddDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleAddSubscription}
              disabled={!addTargetId || (!addInApp && !addEmail)}
              className="bg-clevr-deep-teal hover:bg-clevr-dark-navy"
            >
              Subscribe
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Preferences */}
      <Card>
        <CardHeader>
          <CardTitle className="text-heading-sm flex items-center gap-2">
            <Settings className="h-5 w-5 text-clevr-medium-teal" />
            Preferences
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="name">Display Name</Label>
            <Input
              id="name"
              value={displayName}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
            />
          </div>

          {/* Interest Domains */}
          <div className="space-y-2">
            <Label>Interest Domains</Label>
            {domains && Array.isArray(domains) ? (
              <div className="flex flex-wrap gap-2">
                {domains.map(
                  (d: { _id: string; name: string }) => {
                    const selected = displayDomains.includes(d._id);
                    return (
                      <button
                        key={d._id}
                        type="button"
                        onClick={() => {
                          const current = [...displayDomains];
                          if (selected) {
                            setSelectedDomains(
                              current.filter((id) => id !== d._id)
                            );
                          } else {
                            setSelectedDomains([...current, d._id]);
                          }
                        }}
                        className={`px-3 py-1.5 rounded-full text-body-sm border transition-colors ${
                          selected
                            ? "bg-clevr-deep-teal text-white border-clevr-deep-teal"
                            : "bg-white text-clevr-dark-navy border-gray-200 hover:border-clevr-teal-blue"
                        }`}
                      >
                        {d.name}
                      </button>
                    );
                  }
                )}
              </div>
            ) : (
              <p className="text-body-sm text-muted-foreground">Loading...</p>
            )}
          </div>

          {/* Job Functions */}
          <div className="space-y-2">
            <Label>Job Functions</Label>
            {jobFunctions && Array.isArray(jobFunctions) ? (
              <div className="flex flex-wrap gap-2">
                {jobFunctions.map(
                  (jf: { _id: string; name: string }) => {
                    const selected = displayJobFunctions.includes(jf._id);
                    return (
                      <button
                        key={jf._id}
                        type="button"
                        onClick={() => {
                          const current = [...displayJobFunctions];
                          if (selected) {
                            setSelectedJobFunctions(
                              current.filter((id) => id !== jf._id)
                            );
                          } else {
                            setSelectedJobFunctions([...current, jf._id]);
                          }
                        }}
                        className={`px-3 py-1.5 rounded-full text-body-sm border transition-colors ${
                          selected
                            ? "bg-clevr-deep-teal text-white border-clevr-deep-teal"
                            : "bg-white text-clevr-dark-navy border-gray-200 hover:border-clevr-teal-blue"
                        }`}
                      >
                        {jf.name}
                      </button>
                    );
                  }
                )}
              </div>
            ) : (
              <p className="text-body-sm text-muted-foreground">Loading...</p>
            )}
          </div>

          {/* Preferred Difficulty */}
          <div className="space-y-2">
            <Label htmlFor="difficulty">Preferred Difficulty</Label>
            <Select
              value={displayDifficulty}
              onValueChange={(v) => setDifficulty(v as Difficulty)}
            >
              <SelectTrigger id="difficulty" className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="beginner">Beginner</SelectItem>
                <SelectItem value="intermediate">Intermediate</SelectItem>
                <SelectItem value="expert">Expert</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* PRF-01: Per-Domain Difficulty Preferences */}
          {displayDomains.length > 0 && domains && Array.isArray(domains) && (
            <div className="space-y-2">
              <Label>Difficulty per Domain</Label>
              <p className="text-tiny text-muted-foreground">
                Override the default difficulty for specific interest domains.
              </p>
              <div className="space-y-2">
                {displayDomains.map((domainId: string) => {
                  const domain = (domains as { _id: string; name: string }[]).find(
                    (d) => d._id === domainId
                  );
                  if (!domain) return null;
                  const currentDD = displayDomainDifficulties.find(
                    (dd) => dd.domainId === domainId
                  );
                  return (
                    <div
                      key={domainId}
                      className="flex items-center gap-3 p-2 rounded-lg bg-clevr-light-gray/50"
                    >
                      <span className="text-body-sm font-medium text-clevr-dark-navy min-w-[120px]">
                        {domain.name}
                      </span>
                      <Select
                        value={currentDD?.difficulty ?? "__default__"}
                        onValueChange={(v) => {
                          const current = [...displayDomainDifficulties];
                          const idx = current.findIndex(
                            (dd) => dd.domainId === domainId
                          );
                          if (v === "__default__") {
                            // Remove override — fall back to global default
                            if (idx >= 0) current.splice(idx, 1);
                          } else {
                            if (idx >= 0) {
                              current[idx] = {
                                domainId,
                                difficulty: v as Difficulty,
                              };
                            } else {
                              current.push({
                                domainId,
                                difficulty: v as Difficulty,
                              });
                            }
                          }
                          setDomainDifficulties(current);
                        }}
                      >
                        <SelectTrigger className="w-44">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__default__">
                            Use global default
                          </SelectItem>
                          <SelectItem value="beginner">Beginner</SelectItem>
                          <SelectItem value="intermediate">
                            Intermediate
                          </SelectItem>
                          <SelectItem value="expert">Expert</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Email Digest */}
          <div className="space-y-2">
            <Label htmlFor="digest">Email Digest Frequency</Label>
            <Select
              value={displayDigest}
              onValueChange={(v) =>
                setDigestFrequency(v as DigestFrequency)
              }
            >
              <SelectTrigger id="digest" className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="daily">Daily</SelectItem>
                <SelectItem value="weekly">Weekly</SelectItem>
                <SelectItem value="none">None</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Save */}
          <div className="flex items-center gap-3 pt-2">
            <Button
              onClick={handleSave}
              disabled={!hasChanges || saving}
              className="bg-clevr-deep-teal hover:bg-clevr-dark-navy"
            >
              {saving ? (
                "Saving..."
              ) : saved ? (
                <span className="flex items-center gap-1.5">
                  <CheckCircle className="h-4 w-4" />
                  Saved
                </span>
              ) : (
                <span className="flex items-center gap-1.5">
                  <Save className="h-4 w-4" />
                  Save Changes
                </span>
              )}
            </Button>
            {saved && (
              <span className="text-body-sm text-engagement-full">
                Profile updated successfully.
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
