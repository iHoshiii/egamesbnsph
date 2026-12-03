import Link from "next/link";
import type { LegalSection } from "@/lib/constants/terms-content";

interface LegalDocumentPageProps {
  title: string;
  subtitle: string;
  updatedAt: string;
  sections: LegalSection[];
  otherHref: string;
  otherLabel: string;
}

export function LegalDocumentPage({
  title,
  subtitle,
  updatedAt,
  sections,
  otherHref,
  otherLabel,
}: LegalDocumentPageProps) {
  return (
    <div className="mx-auto w-full max-w-3xl min-w-0 space-y-4 px-3 py-4 sm:space-y-6 sm:px-6 sm:py-8">
      <header className="space-y-3 rounded-2xl border bg-card p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] font-medium text-muted-foreground sm:text-xs">
            Last updated: {updatedAt}
          </p>
          <Link
            href={otherHref}
            className="text-xs font-medium text-cta underline-offset-4 hover:underline"
          >
            Read {otherLabel}
          </Link>
        </div>
        <h1 className="text-lg font-bold tracking-tight sm:text-2xl">{title}</h1>
        <p className="break-words text-xs leading-relaxed text-muted-foreground sm:text-sm">
          {subtitle}
        </p>

        <nav aria-label="Page sections" className="flex flex-wrap gap-1.5 pt-1">
          {sections.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              className="max-w-full rounded-lg border border-border bg-background px-2.5 py-1 text-left text-[11px] leading-snug text-foreground transition-colors hover:border-cta sm:text-xs"
            >
              {section.title}
            </a>
          ))}
        </nav>
      </header>

      <div className="space-y-3 sm:space-y-4">
        {sections.map((section) => (
          <section
            key={section.id}
            id={section.id}
            className="scroll-mt-20 space-y-2.5 rounded-2xl border bg-card p-4 sm:p-5"
          >
            <h2 className="text-sm font-semibold tracking-tight text-foreground sm:text-base">
              {section.title}
            </h2>
            {section.paragraphs.map((text, idx) => (
              <p
                key={idx}
                className="break-words text-xs leading-relaxed text-muted-foreground sm:text-sm"
              >
                {text}
              </p>
            ))}
            {section.bullets && section.bullets.length > 0 && (
              <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-muted-foreground sm:pl-5 sm:text-sm">
                {section.bullets.map((item, idx) => (
                  <li key={idx} className="break-words">
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border bg-card px-4 py-3 text-xs text-muted-foreground sm:px-5">
        <span>egamesbnsph</span>
        <div className="flex flex-wrap items-center gap-4">
          <Link href={otherHref} className="font-medium text-cta hover:underline">
            {otherLabel}
          </Link>
          <Link href="/" className="font-medium text-foreground hover:underline">
            Back to Home
          </Link>
        </div>
      </footer>
    </div>
  );
}
