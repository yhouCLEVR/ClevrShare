import { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

interface FeedSectionProps {
  title: string;
  icon?: ReactNode;
  seeAllHref?: string;
  children: ReactNode;
}

export function FeedSection({ title, icon, seeAllHref, children }: FeedSectionProps) {
  return (
    <section className="animate-fade-in">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          {icon && <span className="text-clevr-medium-teal">{icon}</span>}
          <h2 className="text-heading-sm text-clevr-dark-navy">{title}</h2>
        </div>
        {seeAllHref && (
          <Link
            to={seeAllHref}
            className="flex items-center gap-1 text-body-sm text-clevr-medium-teal hover:text-clevr-deep-teal transition-colors"
          >
            See all
            <ChevronRight className="h-4 w-4" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
