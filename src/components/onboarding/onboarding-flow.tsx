"use client";

import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import { StepDots } from "./step-dots";
import { FeedPreview } from "./feed-preview";
import { CompletionCelebration } from "./completion-celebration";
import { COMPLEXITY_LEVELS } from "@/lib/constants";
import { CheckCircle, Sparkles, ArrowLeft, Lock, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";

interface OnboardingFlowProps {
  onComplete: () => void;
  userName?: string;
}

interface OnboardingState {
  step: number;
  selectedJobFunction: string | null;
  selectedDomains: string[];
  selectedDifficulty: string | null;
}

const STORAGE_KEY = "clevr-onboarding-state";

function loadState(): OnboardingState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveState(state: OnboardingState) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

function clearState() {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(STORAGE_KEY);
}

const BADGE_PREVIEWS = [
  { icon: "📖", label: "First Steps" },
  { icon: "⭐", label: "Engaged Reader" },
  { icon: "🔥", label: "Streak Starter" },
  { icon: "🏆", label: "Domain Explorer" },
];

export function OnboardingFlow({ onComplete, userName }: OnboardingFlowProps) {
  const saved = loadState();
  const [step, setStep] = useState(saved?.step ?? 0);
  const [selectedJobFunction, setSelectedJobFunction] = useState<Id<"jobFunctions"> | null>(
    (saved?.selectedJobFunction as Id<"jobFunctions">) ?? null
  );
  const [selectedDomains, setSelectedDomains] = useState<Id<"domains">[]>(
    (saved?.selectedDomains as Id<"domains">[]) ?? []
  );
  const [selectedDifficulty, setSelectedDifficulty] = useState<
    "beginner" | "intermediate" | "expert" | null
  >((saved?.selectedDifficulty as "beginner" | "intermediate" | "expert") ?? null);
  const [submitting, setSubmitting] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);

  const domains = useQuery(api.domains.list);
  const jobFunctions = useQuery(api.jobFunctions.list);
  const completeOnboarding = useMutation(api.users.completeOnboarding);

  // Persist state on every change
  useEffect(() => {
    saveState({
      step,
      selectedJobFunction: selectedJobFunction as string | null,
      selectedDomains: selectedDomains as string[],
      selectedDifficulty,
    });
  }, [step, selectedJobFunction, selectedDomains, selectedDifficulty]);

  // Step 1: Auto-advance after job function selection
  const handleJobFunctionSelect = useCallback(
    (id: Id<"jobFunctions">) => {
      setSelectedJobFunction(id);
      setTimeout(() => setStep(1), 400);
    },
    []
  );

  const toggleDomain = (id: Id<"domains">) => {
    setSelectedDomains((prev) =>
      prev.includes(id)
        ? prev.filter((d) => d !== id)
        : prev.length < 5
          ? [...prev, id]
          : prev
    );
  };

  const handleComplete = async () => {
    if (!selectedJobFunction || !selectedDifficulty) return;
    setSubmitting(true);
    try {
      await completeOnboarding({
        interestDomainIds: selectedDomains,
        jobFunctionIds: [selectedJobFunction],
        preferredDifficulty: selectedDifficulty,
        emailDigestFrequency: "weekly",
      });
      clearState();
      setShowCelebration(true);
    } catch (err) {
      console.error("Onboarding failed:", err);
      setSubmitting(false);
    }
  };

  // Celebration overlay
  if (showCelebration) {
    return (
      <CompletionCelebration
        userName={userName}
        onComplete={onComplete}
      />
    );
  }

  const DIFFICULTY_OPTIONS = [
    {
      key: "beginner" as const,
      color: COMPLEXITY_LEVELS.beginner.color,
      label: "Beginner",
      desc: "I prefer introductory and foundational content",
    },
    {
      key: "intermediate" as const,
      color: COMPLEXITY_LEVELS.intermediate.color,
      label: "Intermediate",
      desc: "I want a balanced mix of concepts and hands-on practice",
    },
    {
      key: "expert" as const,
      color: COMPLEXITY_LEVELS.expert.color,
      label: "Expert",
      desc: "I am looking for advanced, in-depth technical content",
    },
  ];

  const jobFunctionCount = (jobFunctions ?? []).length;

  return (
    <div className="fixed inset-0 z-40 bg-white overflow-y-auto">
      <div className="flex flex-col items-center justify-center min-h-screen px-4 py-12 pb-24">
      {/* ─── STEP 0: Job Function ─── */}
      <div key={step} className="animate-fade-in w-full flex justify-center">
      {step === 0 && (
        <div className={`w-full ${jobFunctionCount <= 4 ? "max-w-md" : "max-w-2xl"} space-y-6`}>
          <div className="text-center space-y-2">
            <div className="flex justify-center mb-2">
              <div className="h-12 w-12 rounded-full bg-clevr-medium-teal/10 flex items-center justify-center">
                <Briefcase className="h-6 w-6 text-clevr-medium-teal" />
              </div>
            </div>
            <h2 className="text-heading-lg text-clevr-dark-navy">
              What do you do?
            </h2>
            <p className="text-body-sm text-muted-foreground">
              Select the role that best describes you
            </p>
          </div>

          <div className={`${jobFunctionCount <= 4 ? "grid grid-cols-1 gap-3" : "grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[320px] overflow-y-auto"}`}>
            {(jobFunctions ?? []).map((jf) => {
              const isSelected = selectedJobFunction === jf._id;
              return (
                <button
                  key={jf._id}
                  onClick={() => handleJobFunctionSelect(jf._id)}
                  className={`flex items-center gap-3 rounded-xl border-2 p-4 text-left transition-all ${
                    isSelected
                      ? "border-clevr-medium-teal bg-clevr-medium-teal/5 shadow-md"
                      : "border-clevr-light-gray hover:border-clevr-cool-gray hover:shadow-card"
                  }`}
                >
                  {isSelected && (
                    <CheckCircle className="h-5 w-5 text-clevr-medium-teal flex-shrink-0" />
                  )}
                  <span className="text-body-sm text-clevr-dark-navy font-medium">
                    {jf.name}
                  </span>
                </button>
              );
            })}
          </div>

          <StepDots totalSteps={3} currentStep={0} />
        </div>
      )}

      {/* ─── STEP 1: Domains + Live Preview ─── */}
      {step === 1 && (
        <div className="w-full max-w-5xl space-y-6">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setStep(0)}
              className="p-1.5 rounded-lg hover:bg-clevr-light-gray transition-colors"
            >
              <ArrowLeft className="h-4 w-4 text-clevr-cool-gray" />
            </button>
            <div>
              <h2 className="text-heading-lg text-clevr-dark-navy">
                Pick your interests
              </h2>
              <p className="text-body-sm text-muted-foreground">
                Select 1 to 5 topics ({selectedDomains.length}/5 selected)
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-9 gap-6">
            {/* Left: Domain grid — 55% */}
            <div className="lg:col-span-5 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {(domains ?? []).map((domain) => {
                  const isSelected = selectedDomains.includes(domain._id);
                  return (
                    <button
                      key={domain._id}
                      onClick={() => toggleDomain(domain._id)}
                      className={`relative flex flex-col gap-1.5 rounded-xl border-2 p-3.5 text-left transition-all ${
                        isSelected
                          ? "border-clevr-medium-teal bg-clevr-medium-teal/5 shadow-md"
                          : "border-clevr-light-gray hover:border-clevr-cool-gray hover:shadow-card"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className="h-3 w-3 rounded-full flex-shrink-0"
                          style={{ backgroundColor: domain.color ?? "#94B8BF" }}
                        />
                        <span className="text-body-sm text-clevr-dark-navy font-medium line-clamp-2 break-words">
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

            {/* Right: Feed preview — 45% */}
            <div className="lg:col-span-4">
              <FeedPreview domainIds={selectedDomains} />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <StepDots totalSteps={3} currentStep={1} />
            <Button
              onClick={() => setStep(2)}
              disabled={selectedDomains.length === 0}
              className="gap-1 bg-clevr-dark-navy hover:bg-clevr-deep-teal text-white"
            >
              Continue with {selectedDomains.length} topic{selectedDomains.length !== 1 ? "s" : ""}
            </Button>
          </div>
        </div>
      )}

      {/* ─── STEP 2: Difficulty + Launch ─── */}
      {step === 2 && (
        <div className="w-full max-w-5xl space-y-6">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setStep(1)}
              className="p-1.5 rounded-lg hover:bg-clevr-light-gray transition-colors"
            >
              <ArrowLeft className="h-4 w-4 text-clevr-cool-gray" />
            </button>
            <div>
              <h2 className="text-heading-lg text-clevr-dark-navy">
                Set your level
              </h2>
              <p className="text-body-sm text-muted-foreground">
                What level of content do you prefer?
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left: Difficulty cards */}
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3">
                {DIFFICULTY_OPTIONS.map((opt) => {
                  const isSelected = selectedDifficulty === opt.key;
                  return (
                    <button
                      key={opt.key}
                      onClick={() => setSelectedDifficulty(opt.key)}
                      className={`flex items-center gap-4 rounded-xl border-2 p-5 text-left transition-all ${
                        isSelected
                          ? "border-clevr-medium-teal bg-clevr-medium-teal/5 shadow-md"
                          : "border-clevr-light-gray hover:border-clevr-cool-gray hover:shadow-card"
                      }`}
                    >
                      <div
                        className="h-5 w-5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: opt.color }}
                      />
                      <div className="flex-1">
                        <span className="text-heading-sm text-clevr-dark-navy block">
                          {opt.label}
                        </span>
                        <span className="text-body-sm text-muted-foreground">
                          {opt.desc}
                        </span>
                      </div>
                      {isSelected && (
                        <CheckCircle className="h-5 w-5 text-clevr-medium-teal flex-shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Badge teaser */}
              <div className="rounded-xl bg-clevr-light-gray/50 p-4 space-y-3">
                <p className="text-xs font-medium text-clevr-cool-gray uppercase tracking-wide">
                  Badges to earn
                </p>
                <div className="flex items-center gap-3">
                  {BADGE_PREVIEWS.map((badge) => (
                    <div
                      key={badge.label}
                      className="flex flex-col items-center gap-1 group"
                      title={badge.label}
                    >
                      <div className="h-10 w-10 rounded-full bg-white border border-clevr-cool-gray/30 flex items-center justify-center text-lg opacity-50">
                        <Lock className="h-4 w-4 text-clevr-cool-gray" />
                      </div>
                      <span className="text-[10px] text-clevr-cool-gray text-center leading-tight">
                        {badge.label}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-clevr-cool-gray">
                  Click your first article to earn &quot;First Steps&quot;
                </p>
              </div>
            </div>

            {/* Right: Feed preview with difficulty highlights */}
            <div>
              <FeedPreview
                domainIds={selectedDomains}
                selectedDifficulty={selectedDifficulty}
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <StepDots totalSteps={3} currentStep={2} />
            <Button
              onClick={handleComplete}
              disabled={!selectedDifficulty || submitting}
              className="gap-2 bg-clevr-dark-navy hover:bg-clevr-deep-teal text-white px-8 py-3 text-base"
              size="lg"
            >
              {submitting ? (
                "Setting up..."
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Launch my feed
                </>
              )}
            </Button>
          </div>
        </div>
      )}
      </div>
      </div>
    </div>
  );
}
