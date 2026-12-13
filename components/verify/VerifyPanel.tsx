"use client";
import { useMemo, useState } from "react";
import { keccak256, toBytes } from "viem";

interface Hour { id: string; effect: string | null; minutes: number; settledBy: string; model: string | null; graphId: string | null; runId: string | null; path: string[]; clauses: string[] }
interface Pack { key: string; label: string; format: 1 | 2; honesty: string; body: unknown; digest: string; onchainDigest: string | null; tx: string | null; hours: Hour[] }

const digestOf = (body: unknown) => keccak256(toBytes(JSON.stringify(body)));
const GLYPH: Record<string, string> = { script: "■", jev: "◆", agent: "●", person: "▲", none: "·" };
const glyph = (s: string) => GLYPH[s.split(":")[0]] ?? "·";

export function VerifyPanel({ packs }: { packs: Pack[] }) {
  const [active, setActive] = useState(packs[0].key);
  const base = packs.find((p) => p.key === active) ?? packs[0];
  const [text, setText] = useState(() => JSON.stringify(base.body, null, 2));
  const [lastKey, setLastKey] = useState(base.key);
  if (lastKey !== base.key) { setLastKey(base.key); setText(JSON.stringify(base.body, null, 2)); }

  const parsed = useMemo(() => { try { return { ok: true as const, body: JSON.parse(text) as unknown }; } catch (e) { return { ok: false as const, error: (e as Error).message }; } }, [text]);
  const computed = parsed.ok ? digestOf(parsed.body) : null;
  const expected = base.onchainDigest ?? base.digest;
  const match = computed !== null && computed.toLowerCase() === expected.toLowerCase();
  const tamper = () => {
    if (!parsed.ok) return;
    const b = JSON.parse(JSON.stringify(parsed.body)) as { intervals: Record<string, unknown>[] };
    const h = b.intervals[3] ?? b.intervals[0];
    if ("settledBy" in h) h.settledBy = h.settledBy === "script" ? "jev" : "script"; else h.effect = h.effect === "counts" ? "excepted" : "counts";
    setText(JSON.stringify(b, null, 2));
  };

  return (
    <div>
      <div role="tablist" aria-label="Claim packs" className="flex flex-wrap gap-2">
        {packs.map((p) => (
          <button key={p.key} role="tab" aria-selected={p.key === active} onClick={() => setActive(p.key)} className={`min-h-[44px] rounded-[12px] border hair px-4 text-sm ${p.key === active ? "bg-ink text-paper" : "bg-paper-deep"}`}>{p.label}</button>
        ))}
      </div>
      <p className="mt-4 max-w-3xl text-sm text-ink-soft">{base.honesty}</p>

      <section aria-live="polite" className={`mt-6 rounded-[18px] border p-6 ${match ? "border-harbour bg-paper-deep" : "border-flare-ink bg-paper-deep"}`}>
        <p className="tag text-ink-soft">Digest check, computed in your browser</p>
        <p className="display mt-1 text-4xl">{!parsed.ok ? "Not valid JSON" : match ? "Match" : "Mismatch"}</p>
        <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-[170px_1fr]">
          <dt className="text-ink-soft">Computed now</dt><dd className="break-all font-mono">{computed ?? "n/a"}</dd>
          <dt className="text-ink-soft">{base.onchainDigest ? "Recorded onchain" : "Digest of this pack"}</dt><dd className="break-all font-mono">{expected}</dd>
          {base.tx && (<><dt className="text-ink-soft">Transaction</dt><dd className="break-all font-mono"><a className="underline" href={`https://sepolia.basescan.org/tx/${base.tx}`} target="_blank" rel="noreferrer">{base.tx}</a></dd></>)}
        </dl>
        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={tamper} className="min-h-[44px] rounded-[12px] border hair px-4 text-sm">Change one hour and verify again</button>
          <button onClick={() => setText(JSON.stringify(base.body, null, 2))} className="min-h-[44px] rounded-[12px] border hair px-4 text-sm">Restore the pack</button>
        </div>
      </section>

      <h2 className="display mt-12 text-3xl">Every hour, and who settled it</h2>
      <p className="mt-2 text-sm text-ink-soft">■ code &nbsp; ◆ Jev decision &nbsp; ● model &nbsp; ▲ a person &nbsp; The route column names the steps the hour went through.</p>
      <div className="mt-4 overflow-x-auto rounded-[14px] border hair">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-paper-deep text-xs text-ink-soft"><tr><th className="p-3">Hour</th><th className="p-3">Effect</th><th className="p-3">Minutes</th><th className="p-3">Settled by</th><th className="p-3">Run</th><th className="p-3">Route</th></tr></thead>
          <tbody>
            {base.hours.map((h) => (
              <tr key={h.id} className="border-t hair align-top">
                <td className="p-3 font-mono">{h.id}</td><td className="p-3">{h.effect ?? "REVIEW"}</td><td className="p-3 font-mono">{h.minutes}</td>
                <td className="p-3"><span aria-hidden>{glyph(h.settledBy)}</span> {h.settledBy}</td>
                <td className="p-3 break-all font-mono text-xs">{h.runId ?? "none"}{h.graphId && h.graphId !== "harness" ? ` · ${h.graphId}` : ""}</td>
                <td className="p-3 text-xs text-ink-soft">{h.path.join(", ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="display mt-12 text-3xl">The pack</h2>
      <p className="mt-2 text-sm text-ink-soft">This JSON is the exact text that is hashed. Edit it, and the check above runs again.</p>
      <textarea aria-label="Claim pack JSON" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} className="mt-3 h-72 w-full rounded-[14px] border hair bg-paper-deep p-4 font-mono text-xs" />
    </div>
  );
}
