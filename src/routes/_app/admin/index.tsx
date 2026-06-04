import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Link } from "@tanstack/react-router";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";

export const Route = createFileRoute("/_app/admin/")({ component: AdminPage });

function AdminPage() {
  const user = useQuery(api.users.getCurrentUser);
  const domains = useQuery(api.domains.list);
  const teams = useQuery(api.teams.list);
  const jobFunctions = useQuery(api.jobFunctions.list);
  const allUsers = useQuery(api.users.getAllUsers);
  const seedAll = useMutation(api.seed.seedAll);
  const seedArticles = useMutation(api.seedArticles.seedArticles);
  const clearArticles = useMutation(api.seedArticles.clearArticlesForReseed);
  const seedTestUsers = useMutation(api.seed.seedTestUsers);
  const seedNewFeatures = useMutation(api.seedNewFeatures.seedNewFeatures);
  const clearDemoEnv = useMutation(api.demoSeed.clearDemoEnv);
  const populateDemoEnv = useMutation(api.demoSeed.populateDemoEnv);
  const { toast } = useToast();

  const [clearingDemo, setClearingDemo] = useState(false);
  const [populatingDemo, setPopulatingDemo] = useState(false);

  if (user === undefined) {
    return <div className="p-8 text-center text-muted-foreground">Loading...</div>;
  }

  if (!user || !(user.roles ?? []).includes("admin")) {
    return (
      <div className="p-8 text-center">
        <h1 className="text-2xl font-bold text-destructive">Access Denied</h1>
        <p className="mt-2 text-muted-foreground">You need admin privileges to access this page.</p>
      </div>
    );
  }

  const handleSeed = async () => {
    try {
      await seedAll();
      toast({ title: "Seed complete", description: "Default data has been loaded." });
    } catch (e) {
      toast({ title: "Seed failed", description: String(e), variant: "destructive" });
    }
  };

  const handleSeedTestUsers = async () => {
    try {
      const result = await seedTestUsers();
      toast({
        title: "Test users seeded",
        description: `Updated ${result.updated} of ${result.total} test accounts.`,
      });
    } catch (e) {
      toast({ title: "Seed test users failed", description: String(e), variant: "destructive" });
    }
  };

  const handleSeedArticles = async () => {
    try {
      const result = await seedArticles();
      toast({
        title: "Articles seeded",
        description: `Created ${result.articlesCreated} articles, skipped ${result.articlesSkipped} duplicates.`,
      });
    } catch (e) {
      toast({ title: "Article seed failed", description: String(e), variant: "destructive" });
    }
  };

  const handleReseedAll = async () => {
    try {
      const cleared = await clearArticles();
      const articlesResult = await seedArticles();
      const featuresResult = await seedNewFeatures();
      toast({
        title: "Full reseed complete",
        description: `Cleared ${cleared.deleted.articles} articles. Created ${articlesResult.articlesCreated} articles. ${featuresResult.message}`,
      });
    } catch (e) {
      toast({ title: "Reseed failed", description: String(e), variant: "destructive" });
    }
  };

  const handleSeedNewFeatures = async () => {
    try {
      const result = await seedNewFeatures();
      toast({
        title: "New features seeded",
        description: result.message,
      });
    } catch (e) {
      toast({ title: "New features seed failed", description: String(e), variant: "destructive" });
    }
  };

  const handleClearDemo = async () => {
    setClearingDemo(true);
    try {
      const result = await clearDemoEnv();
      toast({
        title: "Demo environment clearing",
        description: result.status,
      });
    } catch (e) {
      toast({ title: "Clear failed", description: String(e), variant: "destructive" });
    } finally {
      setClearingDemo(false);
    }
  };

  const handlePopulateDemo = async () => {
    setPopulatingDemo(true);
    try {
      const result = await populateDemoEnv();
      toast({
        title: "Demo environment populating",
        description: result.status,
      });
    } catch (e) {
      toast({ title: "Populate failed", description: String(e), variant: "destructive" });
    } finally {
      setPopulatingDemo(false);
    }
  };

  const cards = [
    { title: "Domains", description: "Knowledge domains and categories", href: "/admin/domains", count: domains?.length },
    { title: "Teams", description: "Team management and assignments", href: "/admin/teams", count: teams?.length },
    { title: "Job Functions", description: "Job function definitions", href: "/admin/job-functions", count: jobFunctions?.length },
    { title: "Users", description: "User accounts and role management", href: "/admin/users", count: allUsers?.length },
    { title: "Feedback", description: "User feedback and suggestions", href: "/admin/feedback" },
  ];

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Admin Panel</h1>
          <p className="text-muted-foreground mt-1">Manage your CLEVR Knowledge Hub</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleSeed} variant="outline">
            Seed Data
          </Button>
          <Button onClick={handleSeedArticles} variant="outline">
            Seed Articles
          </Button>
          <Button onClick={handleSeedNewFeatures} variant="outline">
            Seed New Features
          </Button>
          <Button onClick={handleReseedAll} variant="destructive">
            Reseed All
          </Button>
          {process.env.NODE_ENV === "development" && (
            <Button onClick={handleSeedTestUsers} variant="outline">
              Seed Test Users
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Demo Environment</CardTitle>
          <CardDescription>
            Reset and populate the environment with realistic demo data — 20 team members,
            600+ interactions, learning paths, assignments, and more.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex gap-3">
          <Button
            onClick={handleClearDemo}
            variant="destructive"
            disabled={clearingDemo}
          >
            {clearingDemo ? "Clearing..." : "Clear Demo Env"}
          </Button>
          <Button
            onClick={handlePopulateDemo}
            variant="default"
            disabled={populatingDemo}
          >
            {populatingDemo ? "Populating..." : "Populate Demo Env"}
          </Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {cards.map((card) => (
          <Link key={card.href} to={card.href}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
              <CardHeader>
                <CardTitle>{card.title}</CardTitle>
                <CardDescription>{card.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">
                  {card.count !== undefined ? card.count : "..."}
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
