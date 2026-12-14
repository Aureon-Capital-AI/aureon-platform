import Link from "next/link";
import { Icon } from "@iconify/react";

/** Placeholder for a section that isn't live yet during early access. */
export function ComingSoon({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center rounded-2xl border border-border bg-card px-6 py-14 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-primary/12 text-primary">
        <Icon icon={icon} className="size-7" />
      </span>
      <span className="mt-4 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wide text-primary">
        Coming soon
      </span>
      <h2 className="mt-3 text-lg font-semibold text-foreground">{title}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{description}</p>
      <Link
        href="/community"
        className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
      >
        Meanwhile, join the conversation in the Community Hub
        <Icon icon="mdi:arrow-right" className="size-4" />
      </Link>
    </div>
  );
}
