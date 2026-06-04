"use client";

import { useEffect, useState } from "react";
import { Sparkles, Award } from "lucide-react";

interface FirstSessionNudgeProps {
  /** Whether this is the user's first session (just completed onboarding) */
  active: boolean;
  /** Called when the nudge should be dismissed (e.g., user clicked an article) */
  onDismiss: () => void;
}

export function FirstSessionNudge({ active, onDismiss }: FirstSessionNudgeProps) {
  const [showWelcome, setShowWelcome] = useState(false);

  useEffect(() => {
    if (!active) return;
    // Show welcome toast after a brief delay
    const timer = setTimeout(() => setShowWelcome(true), 800);
    const autoHide = setTimeout(() => setShowWelcome(false), 6000);
    return () => {
      clearTimeout(timer);
      clearTimeout(autoHide);
    };
  }, [active]);

  if (!active) return null;

  return (
    <>
      {/* Welcome toast — bottom-right */}
      {showWelcome && (
        <div className="fixed bottom-6 right-6 z-40 animate-fade-in">
          <div className="bg-white rounded-xl shadow-lg border border-clevr-light-gray p-4 max-w-xs flex items-start gap-3">
            <div className="h-8 w-8 rounded-full bg-clevr-medium-teal/10 flex items-center justify-center flex-shrink-0">
              <Sparkles className="h-4 w-4 text-clevr-medium-teal" />
            </div>
            <div>
              <p className="text-sm font-semibold text-clevr-dark-navy">
                Welcome to your feed!
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Click any article to start your streak.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** Badge earned toast — shown after first article click */
export function BadgeEarnedToast({ show }: { show: boolean }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (show) {
      setVisible(true);
      const timer = setTimeout(() => setVisible(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [show]);

  if (!visible) return null;

  return (
    <div className="fixed top-6 right-6 z-50 animate-fade-in">
      <div className="bg-white rounded-xl shadow-lg border border-green-200 p-4 max-w-xs flex items-center gap-3">
        <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center animate-badge-earn">
          <Award className="h-5 w-5 text-green-600" />
        </div>
        <div>
          <p className="text-xs font-medium text-green-600 uppercase tracking-wide">
            Badge earned!
          </p>
          <p className="text-sm font-semibold text-clevr-dark-navy">
            First Steps
          </p>
        </div>
      </div>
    </div>
  );
}
