"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { COMPLEXITY_LEVELS } from "@/lib/constants";
import {
  BookOpen,
  CheckCircle,
  ArrowLeft,
  ArrowRight,
  Sparkles,
} from "lucide-react";

interface OnboardingWizardProps {
  onComplete: () => void;
}

// ONB-03: Role selection moved before domain/interest selection
const STEPS = [
  "Welcome",
  "Job Function",
  "Domains",
  "Difficulty",
  "Notifications",
] as const;

export function OnboardingWizard({ onComplete }: OnboardingWizardProps) {
  const [step, setStep] = useState(0);
  const [selectedDomains, setSelectedDomains] = useState<Id<"domains">[]>([]);
  const [selectedJobFunction, setSelectedJobFunction] = useState<Id<"jobFunctions"> | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<
    "beginner" | "intermediate" | "expert" | null
  >(null);
  const [emailDigest, setEmailDigest] = useState<"daily" | "weekly" | "none">("weekly");
  const [submitting, setSubmitting] = useState(false);

  const domains = useQuery(api.domains.list);
  const jobFunctions = useQuery(api.jobFunctions.list);
  const completeOnboarding = useMutation(api.users.completeOnboarding);

  const progressPercent = ((step + 1) / STEPS.length) * 100;

  // ONB-03: Adjusted canProceed for swapped steps (1=job function, 2=domains)
  const canProceed = (): boolean => {
    switch (step) {
      case 0:
        return true;
      case 1:
        return selectedJobFunction !== null;
      case 2:
        return selectedDomains.length >= 1 && selectedDomains.length <= 5;
      case 3:
        return selectedDifficulty !== null;
      case 4:
        return true;
      default:
        return false;
    }
  };

  const handleComplete = async () => {
    if (!selectedJobFunction || !selectedDifficulty) return;
    setSubmitting(true);
    try {
      await completeOnboarding({
        interestDomainIds: selectedDomains,
        jobFunctionIds: [selectedJobFunction],
        preferredDifficulty: selectedDifficulty,
        emailDigestFrequency: emailDigest,
      });
      onComplete();
    } catch (err) {
      console.error("Onboarding failed:", err);
      setSubmitting(false);
    }
  };

  const toggleDomain = (id: Id<"domains">) => {
    setSelectedDomains((prev) =>
      prev.includes(id)
        ? prev.filter((d) => d !== id)
        : prev.length < 5
          ? [...prev, id]
          : prev
    );
  };

  // ONB-04: Generic expertise level descriptions (not Mendix-specific)
  const DIFFICULTY_OPTIONS = [
    { key: "beginner" as const, color: COMPLEXITY_LEVELS.beginner.color, desc: "I prefer introductory and foundational content" },
    { key: "intermediate" as const, color: COMPLEXITY_LEVELS.intermediate.color, desc: "I want a balanced mix of concepts and hands-on practice" },
    { key: "expert" as const, color: COMPLEXITY_LEVELS.expert.color, desc: "I am looking for advanced, in-depth technical content" },
  ];

  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="w-full max-w-xl bg-white rounded-lg shadow-card p-8 space-y-6 animate-fade-in">
        {/* Progress */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-tiny text-muted-foreground">
            <span>Step {step + 1} of {STEPS.length}</span>
            <span>{STEPS[step]}</span>
          </div>
          <Progress value={progressPercent} className="h-2" />
        </div>

        {/* Step content — ONB-03: Step 1 = Job Function, Step 2 = Domains */}
        <div className="min-h-[280px] animate-fade-in" key={step}>
          {step === 0 && <StepWelcome />}
          {step === 1 && (
            <StepJobFunction
              jobFunctions={jobFunctions ?? []}
              selected={selectedJobFunction}
              onSelect={setSelectedJobFunction}
            />
          )}
          {step === 2 && (
            <StepDomains
              domains={domains ?? []}
              selected={selectedDomains}
              onToggle={toggleDomain}
            />
          )}
          {step === 3 && (
            <StepDifficulty
              options={DIFFICULTY_OPTIONS}
              selected={selectedDifficulty}
              onSelect={setSelectedDifficulty}
            />
          )}
          {step === 4 && (
            <StepNotifications
              value={emailDigest}
              onChange={setEmailDigest}
            />
          )}
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between pt-2">
          <Button
            variant="outline"
            onClick={() => setStep((s) => s - 1)}
            disabled={step === 0}
            className="gap-1"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>

          {step < STEPS.length - 1 ? (
            <Button
              onClick={() => setStep((s) => s + 1)}
              disabled={!canProceed()}
              className="gap-1 bg-clevr-dark-navy hover:bg-clevr-deep-teal text-white"
            >
              Next
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              onClick={handleComplete}
              disabled={submitting || !canProceed()}
              className="gap-1 bg-clevr-dark-navy hover:bg-clevr-deep-teal text-white"
            >
              {submitting ? "Setting up..." : "Get Started"}
              <Sparkles className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Step Components ─────────────────────────────────────────────── */

function StepWelcome() {
  return (
    <div className="flex flex-col items-center text-center space-y-4 py-6">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-clevr-light-gray">
        <BookOpen className="h-8 w-8 text-clevr-medium-teal" />
      </div>
      <h2 className="text-heading-lg text-clevr-dark-navy">
        Welcome to CLEVR Knowledge Hub
      </h2>
      <p className="text-body text-muted-foreground max-w-md">
        Your personalized learning feed is just a few steps away. We will tailor
        content recommendations to match your interests, role, and expertise
        level.
      </p>
      <p className="text-body-sm text-clevr-medium-teal font-medium">
        Let&apos;s personalize your experience
      </p>
    </div>
  );
}

// ONB-03: Job function selection from configurable jobFunctions table (admin-managed)
function StepJobFunction({
  jobFunctions,
  selected,
  onSelect,
}: {
  jobFunctions: { _id: Id<"jobFunctions">; name: string }[];
  selected: Id<"jobFunctions"> | null;
  onSelect: (id: Id<"jobFunctions">) => void;
}) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-heading-lg text-clevr-dark-navy">
          What is your role?
        </h2>
        <p className="text-body-sm text-muted-foreground mt-1">
          Select the job function that best describes you
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[240px] overflow-y-auto">
        {jobFunctions.map((jf) => {
          const isSelected = selected === jf._id;
          return (
            <button
              key={jf._id}
              onClick={() => onSelect(jf._id)}
              className={`flex items-center gap-2 rounded-lg border-2 p-3 text-left transition-all ${
                isSelected
                  ? "border-clevr-medium-teal bg-clevr-medium-teal/5"
                  : "border-clevr-light-gray hover:border-clevr-cool-gray"
              }`}
            >
              {isSelected && <CheckCircle className="h-4 w-4 text-clevr-medium-teal flex-shrink-0" />}
              <span className="text-body-sm text-clevr-dark-navy font-medium">
                {jf.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ONB-02: Domains grouped by category for scannable layout
function StepDomains({
  domains,
  selected,
  onToggle,
}: {
  domains: { _id: Id<"domains">; name: string; icon?: string; color?: string; description?: string }[];
  selected: Id<"domains">[];
  onToggle: (id: Id<"domains">) => void;
}) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-heading-lg text-clevr-dark-navy">
          What interests you?
        </h2>
        <p className="text-body-sm text-muted-foreground mt-1">
          Select 1 to 5 domains ({selected.length}/5 selected)
        </p>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[280px] overflow-y-auto">
        {domains.map((domain) => {
          const isSelected = selected.includes(domain._id);
          return (
            <button
              key={domain._id}
              onClick={() => onToggle(domain._id)}
              className={`relative flex flex-col gap-1 rounded-lg border-2 p-3 text-left transition-all ${
                isSelected
                  ? "border-clevr-medium-teal bg-clevr-medium-teal/5"
                  : "border-clevr-light-gray hover:border-clevr-cool-gray"
              }`}
            >
              <div className="flex items-center gap-2">
                <div
                  className="h-3 w-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: domain.color ?? "#94B8BF" }}
                />
                <span className="text-body-sm text-clevr-dark-navy font-medium truncate">
                  {domain.name}
                </span>
              </div>
              {domain.description && (
                <span className="text-[11px] text-muted-foreground line-clamp-1 pl-5">
                  {domain.description}
                </span>
              )}
              {isSelected && (
                <CheckCircle className="absolute top-2 right-2 h-4 w-4 text-clevr-medium-teal" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function StepDifficulty({
  options,
  selected,
  onSelect,
}: {
  options: { key: "beginner" | "intermediate" | "expert"; color: string; desc: string }[];
  selected: "beginner" | "intermediate" | "expert" | null;
  onSelect: (d: "beginner" | "intermediate" | "expert") => void;
}) {
  const labels = { beginner: "Beginner", intermediate: "Intermediate", expert: "Expert" };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-heading-lg text-clevr-dark-navy">
          Preferred difficulty
        </h2>
        <p className="text-body-sm text-muted-foreground mt-1">
          What level of content do you prefer?
        </p>
      </div>
      <div className="grid grid-cols-1 gap-3">
        {options.map((opt) => {
          const isSelected = selected === opt.key;
          return (
            <button
              key={opt.key}
              onClick={() => onSelect(opt.key)}
              className={`flex items-center gap-4 rounded-lg border-2 p-4 text-left transition-all ${
                isSelected
                  ? "border-clevr-medium-teal bg-clevr-medium-teal/5"
                  : "border-clevr-light-gray hover:border-clevr-cool-gray"
              }`}
            >
              <div
                className="h-4 w-4 rounded-full flex-shrink-0"
                style={{ backgroundColor: opt.color }}
              />
              <div>
                <span className="text-heading-sm text-clevr-dark-navy block">
                  {labels[opt.key]}
                </span>
                <span className="text-body-sm text-muted-foreground">
                  {opt.desc}
                </span>
              </div>
              {isSelected && (
                <CheckCircle className="h-5 w-5 text-clevr-medium-teal ml-auto flex-shrink-0" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function StepNotifications({
  value,
  onChange,
}: {
  value: "daily" | "weekly" | "none";
  onChange: (v: "daily" | "weekly" | "none") => void;
}) {
  const options = [
    { key: "daily" as const, label: "Daily digest", desc: "Get a summary every morning" },
    { key: "weekly" as const, label: "Weekly digest", desc: "A curated roundup each Monday" },
    { key: "none" as const, label: "No emails", desc: "I will check the app directly" },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-heading-lg text-clevr-dark-navy">
          Email preferences
        </h2>
        <p className="text-body-sm text-muted-foreground mt-1">
          How often would you like email digests?
        </p>
      </div>
      <div className="grid grid-cols-1 gap-3">
        {options.map((opt) => {
          const isSelected = value === opt.key;
          return (
            <button
              key={opt.key}
              onClick={() => onChange(opt.key)}
              className={`flex items-center gap-4 rounded-lg border-2 p-4 text-left transition-all ${
                isSelected
                  ? "border-clevr-medium-teal bg-clevr-medium-teal/5"
                  : "border-clevr-light-gray hover:border-clevr-cool-gray"
              }`}
            >
              <div
                className={`h-4 w-4 rounded-full border-2 flex-shrink-0 ${
                  isSelected
                    ? "border-clevr-medium-teal bg-clevr-medium-teal"
                    : "border-clevr-cool-gray"
                }`}
              />
              <div>
                <span className="text-heading-sm text-clevr-dark-navy block">
                  {opt.label}
                </span>
                <span className="text-body-sm text-muted-foreground">
                  {opt.desc}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
