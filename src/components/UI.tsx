import { Link } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import type { ReactNode } from "react";
export function External({
  href,
  children,
  className = "",
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <a
      href={href}
      className={className}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
      <ExternalLink className="external-icon" size={14} aria-hidden="true" />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
export function PageIntro({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="page-intro">
      <div className="container">
        <div className="intro-margin">
          <Link to="/">FedFam</Link>
          <span className="intro-divider" aria-hidden="true">
            /
          </span>
          <span>{eyebrow}</span>
        </div>
        <div className="intro-main">
          <h1>{title}</h1>
          <div className="intro-copy">{children}</div>
        </div>
      </div>
    </section>
  );
}
export function SectionHeading({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="section-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
      </div>
      {children}
    </div>
  );
}
export function Notice({ children }: { children: ReactNode }) {
  return (
    <div className="notice">
      <span className="notice-label">Please note</span>
      <div>{children}</div>
    </div>
  );
}
export function Empty({ onClear }: { onClear: () => void }) {
  return (
    <div className="empty">
      <h2>No matches yet</h2>
      <p>Try a broader search or clear your filters to explore everything.</p>
      <button className="button secondary" onClick={onClear}>
        Clear filters
      </button>
    </div>
  );
}
export function MissionCTA() {
  return (
    <section className="mission-cta">
      <div className="container">
        <div>
          <p className="eyebrow">Support FedFam</p>
          <h2>For the people who serve.</h2>
          <p>
            Support a mission built on connections, outreach, resources, and
            wellness.
          </p>
        </div>
        <Link className="button light" to="/donate">
          Support FedFam
        </Link>
      </div>
    </section>
  );
}
