/** Colour tones a space icon can use. Client-safe (no DB imports). */
export const SPACE_TONES = [
  "primary",
  "bull",
  "gold",
  "violet",
  "sky",
  "amber",
  "rose",
] as const;

export const toneClasses: Record<string, string> = {
  primary: "bg-primary/12 text-primary",
  bull: "bg-bull/12 text-bull",
  gold: "bg-gold/15 text-gold",
  violet: "bg-violet-400/15 text-violet-400",
  sky: "bg-sky-400/15 text-sky-400",
  amber: "bg-amber-400/15 text-amber-400",
  rose: "bg-rose-400/15 text-rose-400",
};
