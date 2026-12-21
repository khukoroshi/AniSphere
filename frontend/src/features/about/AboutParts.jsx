import { useId } from "react";

import Card from "../../components/common/Card";
import { ExternalLink } from "../../components/common/icons";

export function AboutSection({ title, children }) {
  const headingId = useId();
  return (
    <Card
      as="section"
      aria-labelledby={headingId}
      className="space-y-3 p-5 sm:p-6"
    >
      <h2 id={headingId} className="text-lg font-semibold text-fg">
        {title}
      </h2>
      {children}
    </Card>
  );
}

export function NewTabLink({ href, label, hint }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-11 items-center gap-2 rounded-md text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      {label}
      <ExternalLink size={16} aria-hidden="true" />
      <span className="sr-only">{hint}</span>
    </a>
  );
}
