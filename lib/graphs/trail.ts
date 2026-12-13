import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import type { GraphVoyage } from "./route";
import { statementDigest } from "../chain/digest";

/**
 * Digest format 2. The preimage of the statement digest that a person signs on Base now carries, for every hour,
 * who settled it and the graph run that did, so the audit trail travels with the claim and needs no contract change.
 * Format 1 (November) stays as it was and still verifies; the verifier reads the `format` field.
 */
export interface TrailHour {
  id: string; effect: string | null; minutes: number; clauses: string[]; lines: string[];
  settledBy: string; graphId: string | null; runId: string | null; path: string[];
}
export interface DigestBodyV2 {
  format: 2;
  voyage: string;
  rulebook: string;
  total: string;
  graphs: Record<string, { id: string; runId: string | null; promptSha256: string; scriptSha256: Record<string, string> }>;
  intervals: TrailHour[];
}

const sha = (s: string | Buffer) => createHash("sha256").update(s).digest("hex");

/** Hashes of the exact text each graph was generated from and each script file it runs. */
export function graphSourceHashes(root = "graphs"): Record<string, { promptSha256: string; scriptSha256: Record<string, string> }> {
  const out: Record<string, { promptSha256: string; scriptSha256: Record<string, string> }> = {};
  const scripts: Record<string, string[]> = {
    log: ["parse_classify", "build_intervals", "assemble"], rule: ["settle_by_terms", "precedence", "final_checks"],
    claim: ["graph_clock", "bar_clock", "doc_cursor", "coverage", "final_checks"], answer: ["quarantine", "objection_cursor", "recompute", "settlement_math", "final_checks"],
  };
  for (const g of Object.keys(scripts)) {
    out[g] = { promptSha256: sha(readFileSync(`${root}/${g}/prompt.md`)), scriptSha256: Object.fromEntries(scripts[g].map((s) => [s, sha(readFileSync(`${root}/${g}/scripts/${s}.mjs`))])) };
  }
  return out;
}

export function bodyV2(voyage: string, rulebook: string, v: GraphVoyage): DigestBodyV2 {
  const hashes = graphSourceHashes();
  const graphs: DigestBodyV2["graphs"] = {
    log: { id: v.log.graphId, runId: v.log.runId, ...hashes.log },
    rule: { id: v.hours[0]?.graphId ?? "", runId: null, ...hashes.rule },
    claim: { id: v.claim.graphId, runId: v.claim.runId, ...hashes.claim },
  };
  return {
    format: 2, voyage, rulebook, total: v.statement.demurrageCents.toString(), graphs,
    intervals: v.hours.map((h) => ({ id: h.id, effect: h.finalEffect, minutes: h.to - h.from, clauses: h.answer.clause_ids, lines: h.answer.line_ids, settledBy: h.answer.settled_by, graphId: h.graphId, runId: h.runId, path: h.answer.path })),
  };
}

export const digestV2 = (body: DigestBodyV2) => statementDigest(body);
