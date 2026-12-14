import { writeFileSync } from "node:fs";
import recorded from "../data/demo/recorded-run.json";
import { ServGraphs, graphIdsFromEnv } from "../lib/graphs/client";
import { answerAnswerZ } from "../lib/graphs/schemas";

// One live call to the answer graph: a charterer's reply against the demo voyage's stored rulings.
const ids = graphIdsFromEnv();
if (!ids) throw new Error("set the four LAYDAYS_GRAPH_* ids");
const rate = 1800000;
const ivs = (recorded as any).intervals as any[];
const input = {
  email: "Hi Meera, we do not accept the rain stoppage I09: our terminal says discharge was running. We also dispute I11, the shore equipment break, which we think was the vessel's own gear. The rest looks fine. Regards, Charterer ops",
  claim_cents: Number((recorded as any).floorCents),
  rate_cents_per_day: rate,
  intervals: ivs.map((i) => {
    const mins = i.to - i.from;
    const counts = i.finalEffect === "counts";
    return { id: i.id, effect: i.finalEffect ?? "review", text: i.text, from: i.from, to: i.to, cents: counts ? Math.floor((mins * rate) / 1440) : 0, clock_minutes: counts ? mins : 0, statement_minutes: counts ? mins : 0, calendar_note: "", rulings_run_id: null };
  }),
  allowed_numbers: [],
};
const t0 = Date.now();
try {
  const r = await new ServGraphs(ids).run("laydays-answer", input, answerAnswerZ);
  console.log("OK", r.runId, r.durationMs + "ms");
  console.log(JSON.stringify(r.output, null, 1).slice(0, 1500));
  writeFileSync("/tmp/answer-live.json", JSON.stringify({ runId: r.runId, out: r.output }));
} catch (e) {
  const g = e as any;
  console.log("FAIL", g.status, g.runId, String(g.message).slice(0, 1200), Date.now() - t0 + "ms");
}
