import Link from "next/link";
import { Page } from "@/components/shell/Page";
import { Glyph } from "@/components/graphs/Glyph";
import { ShareBar } from "@/components/graphs/ShareBar";
import { usd } from "@/lib/view";
import { COUNTS, GRAPHS } from "@/lib/graphs/spec";
import { graphStatus, harnessShare } from "@/lib/graphs/status";

export const dynamic = "force-dynamic";

const KIND: Record<string, string> = { script: "Code", decision: "Jev decision", agent: "Agent" };

export default function Graphs() {
  const st = graphStatus();
  const hs = harnessShare();
  return (
    <Page tag="Graph Sharding" title="Four graphs, and who does each step" wide intro="Laydays used to call a model for every step, even for hours the calendar had already decided. The work is now four SERV graphs of typed steps. The rule for the split: code where the charter party's own terms decide, a Jev decision where a rulebook must be read, and an agent only where the rulebooks still disagree or a person needs words.">
      <section aria-label="Status" className="rounded-[18px] border hair bg-paper-deep p-6">
        <p className="tag text-ink-soft">Status of this deployment</p>
        <p className="display mt-1 text-3xl">{st.live ? "All four graphs are connected" : "Graphs not connected here yet"}</p>
        <p className="mt-2 max-w-3xl text-sm text-ink-soft">{st.live ? "Every ruling made on the graph route records the graph and run that made it, and the claim carries that trail inside the statement a person signs." : "The graph sources, scripts and checks are in the repository and tested. The graphs are generated in the SERV console from graphs/*/prompt.md, and this page changes when their ids are set. Until then the live route stays the November crew, and nothing switches by itself."}</p>
        <ul className="mt-3 flex flex-wrap gap-2 text-xs">
          {GRAPHS.map((g) => <li key={g.key} className="rounded-full border hair px-3 py-1 font-mono">{g.name}: {st.names[g.name as keyof typeof st.names] ? "connected" : "not connected"}</li>)}
        </ul>
      </section>

      <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <span className="flex items-center gap-2"><Glyph type="script" /> Code, no model</span>
        <span className="flex items-center gap-2"><Glyph type="decision" /> Decision on Jev</span>
        <span className="flex items-center gap-2"><Glyph type="agent" /> Agent, on the model it needs</span>
        <span className="text-ink-soft">Designed: {COUNTS.script} scripts, {COUNTS.decision} decisions, {COUNTS.agent} agents. The console's own counts are recorded in graphs/*/graph.md.</span>
      </div>

      <div className="mt-8 space-y-10">
        {GRAPHS.map((g) => (
          <section key={g.key} aria-labelledby={`g-${g.key}`}>
            <h2 id={`g-${g.key}`} className="display text-3xl">{g.name}</h2>
            <p className="mt-1 text-sm text-ink-soft">{g.runs}</p>
            <p className="mt-2 max-w-3xl text-[15px] leading-relaxed">{g.blurb}</p>
            <ol className="mt-4 flex flex-wrap gap-2" aria-label={`${g.name} steps`}>
              {g.steps.map((s, i) => (
                <li key={s.name} className="flex items-center gap-2"><a href={`#${g.key}-${s.name}`} className="flex min-h-[44px] items-center gap-2 rounded-[12px] border hair bg-paper-deep px-3 font-mono text-xs"><Glyph type={s.type} />{s.name}</a>{i < g.steps.length - 1 && <span aria-hidden className="text-ink-soft">→</span>}</li>
              ))}
            </ol>
            <div className="mt-4 divide-y hair rounded-[14px] border hair">
              {g.steps.map((s) => (
                <details key={s.name} id={`${g.key}-${s.name}`} className="group p-4">
                  <summary className="flex min-h-[44px] cursor-pointer items-center gap-3 text-sm"><Glyph type={s.type} /><span className="font-mono">{s.name}</span><span className="text-ink-soft">{s.type === "decision" ? "Jev decision" : `${KIND[s.type]}, ${s.model}`}</span></summary>
                  <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-[140px_1fr]">
                    <dt className="text-ink-soft">Reads</dt><dd>{s.reads}</dd>
                    <dt className="text-ink-soft">Returns</dt><dd>{s.returns}</dd>
                    <dt className="text-ink-soft">Why this type</dt><dd>{s.why}</dd>
                  </dl>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>

      <h2 className="display mt-14 text-3xl">Where the hours went</h2>
      {hs ? (
        <>
          <p className="mt-2 max-w-3xl text-sm text-ink-soft">{hs.voyage}. {hs.label}. Measured on {hs.date}.</p>
          <div className="mt-4"><ShareBar minutes={hs.minutes} total={hs.minutes.total} /></div>
          <p className="mt-4 max-w-3xl text-sm">{hs.intervals.script} of {hs.intervals.total} intervals were settled by script. {hs.script_settled_agreeing_with_november.agree} of {hs.script_settled_agreeing_with_november.of} of those agree with the ruling the November crew made. The rule graph needed {hs.rule_graph_model_step_visits} model-backed step visits for the other {hs.intervals.total - hs.intervals.script}. The graph's clock and Laydays' own clock gave the same {usd(BigInt(hs.two_clocks.app_cents))}, to the cent.</p>
          <p className="mt-2 max-w-3xl text-xs text-ink-soft">What this does not show: it is one voyage, the phrase table and the terms were written while reading this log, and the model steps were replayed, not run. The first full run through the console graphs replaces it.</p>
        </>
      ) : <p className="mt-2 text-sm text-ink-soft">Not yet measured.</p>}

      <p className="mt-10 text-sm text-ink-soft">Every presented claim carries its own trail. <Link className="underline underline-offset-4" href="/verify/orla-jansen">Verify a claim</Link> rebuilds the digest in your browser and lists the route of every hour.</p>
    </Page>
  );
}
