import { demoSummary } from "../view";
import { statementDigest } from "../chain/digest";
import { latestOnchain } from "../onchain";
import { computeStatement } from "../laytime/clock";
import recorded from "../../data/demo/recorded-run.json";
import cpClauses from "../../data/demo/cp-clauses.json";
import calendar from "../../data/demo/port-calendar.json";
import terms from "../../data/demo/terms.json";
import { readFileSync } from "node:fs";
import { DEFINITION_IDS } from "../pipeline";
import { ReplayHarness } from "./harness";
import { ruleVoyageViaGraphs } from "./route";
import { bodyV2, digestV2 } from "./trail";

export interface PackHour { id: string; effect: string | null; minutes: number; settledBy: string; model: string | null; graphId: string | null; runId: string | null; path: string[]; clauses: string[] }
export interface Pack {
  key: string; label: string; format: 1 | 2; honesty: string;
  body: unknown; digest: string; onchainDigest: string | null; tx: string | null; hours: PackHour[];
}

/** The claim presented on Base Sepolia in November, rebuilt from the recorded run exactly as scripts/record-onchain.ts built it. */
export function novemberPack(): Pack {
  const s = demoSummary();
  const own: Record<string, "excepted"> = {};
  for (const i of s.intervals) if (i.verdict === "REVIEW") own[i.id] = "excepted";
  const rows = s.intervals.map((i) => ({ ...i, final: own[i.id] ?? i.effect, person: !!own[i.id] }));
  const st = computeStatement({ allowedMinutes: 2160, commencesAt: s.commencesAt, demurrageRateCentsPerDay: 1800000n, despatchHalfRate: true, intervals: rows.map((r) => ({ id: r.id, from: r.from, to: r.to, effect: r.final as "counts", appliesOnDemurrage: r.appliesOnDemurrage })) });
  const body = { voyage: "orla-jansen", rulebook: s.rulebookVersion, total: st.demurrageCents.toString(), intervals: rows.map((r) => ({ id: r.id, effect: r.final, minutes: r.minutes, clauses: r.clauseIds, byPerson: r.person })) };
  const chain = latestOnchain();
  const tx = chain?.steps.find((x) => x.kind === "transaction" && /presents the complete claim/.test(x.step))?.tx ?? null;
  const hours: PackHour[] = rows.map((r, idx) => {
    const batch = Math.floor(idx / 7) + 1;
    const step = r.person ? s.steps.find((x) => x.role === "Senior Reader") : s.steps.find((x) => x.role === `Clause Reader (batch ${batch})`);
    return { id: r.id, effect: r.final, minutes: r.minutes, settledBy: r.person ? "person" : `agent:${step?.model ?? "model"}`, model: step?.model ?? null, graphId: null, runId: step?.requestId ?? null, path: r.person ? ["Clause Reader", "Senior Reader", "Meera Pillai signed"] : ["Port Clerk", `Clause Reader (batch ${batch})`, "citation check"], clauses: r.clauseIds };
  });
  return {
    key: "november", label: "Presented on Base Sepolia, 15 November 2026", format: 1,
    honesty: "Format 1. The route in November called models directly, so each hour shows the SERV request that ruled it, not a graph run. This is the claim a person signed.",
    body, digest: statementDigest(body), onchainDigest: chain?.statementDigest ?? null, tx, hours,
  };
}

/** A format 2 claim produced by the replay harness. It shows the shape of the graph trail; it is not a Graph Sharding run. */
export async function harnessPack(): Promise<Pack> {
  const cp = cpClauses as never as { noticeMinutes: number; requiredDocuments: { key: string; bit: number; label: string }[] } & Record<string, unknown>;
  const v = await ruleVoyageViaGraphs({
    sofRaw: readFileSync("data/demo/sof.txt", "utf8"), cp: cp as never, calendar: calendar as never,
    definitions: DEFINITION_IDS.map((id) => ({ id, title: id, text: "" })), terms: terms as never, offsetMinutes: -300,
    nowMinutes: (recorded as { timeline: { completedAt: number } }).timeline.completedAt + 1440,
    documents: cp.requiredDocuments.map((d) => ({ name: d.label, first_page: "", sha256: "harness", kind: d.key })) as never,
  }, new ReplayHarness());
  const body = bodyV2("orla-jansen", (recorded as { rulebookVersion: string }).rulebookVersion, v);
  const hours: PackHour[] = v.hours.map((h) => ({ id: h.id, effect: h.finalEffect, minutes: h.to - h.from, settledBy: h.answer.settled_by, model: null, graphId: h.graphId, runId: h.runId, path: h.answer.path, clauses: h.answer.clause_ids }));
  return {
    key: "harness", label: "Format 2 sample from the replay harness", format: 2,
    honesty: "Format 2 from the replay harness. The script steps ran for real; the Jev and agent answers were replayed from the November run, so graph and run ids are empty. It shows what a graph claim carries. It is not a Graph Sharding run.",
    body, digest: digestV2(body), onchainDigest: null, tx: null, hours,
  };
}
