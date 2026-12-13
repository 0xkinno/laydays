import type { StepType } from "@/lib/graphs/spec";

/** Square is code, diamond is a Jev decision, circle is an agent. Colour is never the only signal. */
export function Glyph({ type, size = 18 }: { type: StepType | "person"; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 20 20", "aria-hidden": true } as const;
  if (type === "script") return <svg {...common}><rect x="3" y="3" width="14" height="14" rx="2" fill="none" stroke="var(--color-ink)" strokeWidth="1.6" /></svg>;
  if (type === "decision") return <svg {...common}><path d="M10 2 18 10 10 18 2 10Z" fill="var(--color-signal)" stroke="var(--color-ink)" strokeWidth="1.4" /></svg>;
  if (type === "agent") return <svg {...common}><circle cx="10" cy="10" r="7.5" fill="var(--color-harbour)" /></svg>;
  return <svg {...common}><path d="M10 3 18 17H2Z" fill="var(--color-flare)" stroke="var(--color-ink)" strokeWidth="1.2" /></svg>;
}
