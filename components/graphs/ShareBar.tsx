import { Glyph } from "./Glyph";

export interface Share { minutes: Record<"script" | "jev" | "agent" | "review", number>; total: number }

/** One stacked bar of interval minutes by who settled them. The numbers come from a recorded file, never typed here. */
export function ShareBar({ minutes, total }: Share) {
  const parts: [keyof Share["minutes"], string, string, "script" | "decision" | "agent" | "person"][] = [
    ["script", "Code, no model", "var(--color-ink)", "script"],
    ["jev", "Jev decisions", "var(--color-signal)", "decision"],
    ["agent", "Model", "var(--color-harbour)", "agent"],
    ["review", "A person", "var(--color-flare)", "person"],
  ];
  return (
    <div>
      <div role="img" aria-label={parts.map(([k, l]) => `${l} ${((minutes[k] / total) * 100).toFixed(1)} percent`).join(", ")} className="flex h-9 overflow-hidden rounded-[10px] border hair">
        {parts.filter(([k]) => minutes[k] > 0).map(([k, l, c]) => <div key={k} title={l} style={{ width: `${(minutes[k] / total) * 100}%`, background: c }} />)}
      </div>
      <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-4">
        {parts.map(([k, l, , t]) => (
          <li key={k} className="flex items-center gap-2"><Glyph type={t} /><span><span className="font-mono">{((minutes[k] / total) * 100).toFixed(1)}%</span> <span className="text-ink-soft">{l}</span></span></li>
        ))}
      </ul>
    </div>
  );
}
