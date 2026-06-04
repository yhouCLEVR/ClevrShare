"use client";

import { useEffect, useState } from "react";
import { CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CompletionCelebrationProps {
  userName?: string;
  onComplete: () => void;
}

const CONFETTI_COLORS = [
  "#7DAAB4", "#EE8D8F", "#B9AC8D", "#94B8BF",
  "#2DA85F", "#E8943A", "#163D50", "#5D7582",
];

// Pre-computed particle configs to avoid Math.random() in render
const CONFETTI_PARTICLES = [
  { w: 10, h: 8, leftOffset: 2, delay: 0, duration: 1.3 },
  { w: 12, h: 10, leftOffset: 4, delay: 0.12, duration: 1.5 },
  { w: 9, h: 11, leftOffset: 1, delay: 0.24, duration: 1.4 },
  { w: 13, h: 9, leftOffset: 3, delay: 0.36, duration: 1.7 },
  { w: 11, h: 12, leftOffset: 0, delay: 0.48, duration: 1.2 },
  { w: 8, h: 10, leftOffset: 5, delay: 0.60, duration: 1.6 },
  { w: 14, h: 8, leftOffset: 2, delay: 0.72, duration: 1.8 },
  { w: 10, h: 13, leftOffset: 1, delay: 0.84, duration: 1.4 },
];

export function CompletionCelebration({ userName, onComplete }: CompletionCelebrationProps) {
  const [visible, setVisible] = useState(true);
  const [showButton, setShowButton] = useState(false);

  useEffect(() => {
    const buttonTimer = setTimeout(() => setShowButton(true), 1200);
    const autoTimer = setTimeout(() => {
      setVisible(false);
      setTimeout(onComplete, 500);
    }, 2500);
    return () => {
      clearTimeout(buttonTimer);
      clearTimeout(autoTimer);
    };
  }, [onComplete]);

  const handleSkip = () => {
    setVisible(false);
    setTimeout(onComplete, 300);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-white transition-opacity duration-500 ${
        visible ? "opacity-100" : "opacity-0 pointer-events-none"
      }`}
    >
      {/* Confetti particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {CONFETTI_COLORS.map((color, i) => {
          const p = CONFETTI_PARTICLES[i];
          return (
            <div
              key={i}
              className="absolute rounded-full animate-confetti-fall"
              style={{
                width: `${p.w}px`,
                height: `${p.h}px`,
                backgroundColor: color,
                left: `${10 + (i * 10) + p.leftOffset}%`,
                top: "-20px",
                animationDelay: `${p.delay}s`,
                animationDuration: `${p.duration}s`,
              }}
            />
          );
        })}
      </div>

      {/* Center celebration content */}
      <div className="text-center space-y-4 animate-celebration-enter">
        <div className="flex items-center justify-center">
          <div className="h-16 w-16 rounded-full bg-green-100 flex items-center justify-center animate-badge-earn">
            <CheckCircle className="h-10 w-10 text-green-500" />
          </div>
        </div>
        <h2 className="text-2xl font-bold text-clevr-dark-navy">
          You&apos;re all set{userName ? `, ${userName}` : ""}!
        </h2>
        <p className="text-sm text-muted-foreground">
          Your personalized feed is ready
        </p>
        {showButton && (
          <div className="animate-fade-in pt-2">
            <Button
              onClick={handleSkip}
              className="bg-clevr-dark-navy hover:bg-clevr-deep-teal text-white px-6"
            >
              Go to my feed
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
