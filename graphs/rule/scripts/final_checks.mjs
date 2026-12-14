// Last step of the SERV graph "laydays-rule": code checks the answer as if a stranger wrote it.
// Every clause id and line id must exist, the effect must match the branches, the words must follow house style and
// any number in the words must be a number from the facts. A failed check does not repair anything: the hour
// becomes REVIEW for a person, with the cause in plain words. Laydays recomputes the same checks itself.

const ID_PATTERN = /\b(?:CP|PR|L)-\d+\b|\bL\d{2,}\b|\bI\d{2,}\b/g;
const HYPE = /\b(seamless|cutting-edge|revolutionary|game-changing|leverage|robust|world-class|unlock|empower)\b/i;

function finalChecksInner(input) {
  const { interval, catalog, settled, precedence, weighed, holds, reason_text: reasonText, allowed_numbers: allowedNumbers } = input;
  const path = [];
  const fail = (why, partial) => ({
    result: { interval_id: interval.id, verdict: "REVIEW", effect: null, clause_ids: partial?.clause_ids || [], line_ids: partial?.line_ids || [interval.start_line, interval.end_line], reason: partial?.reason || "", settled_by: partial?.settled_by || "none", path, applies_on_demurrage: false, suggestion: partial?.suggestion || null, refused: why },
    case: "review",
  });
  const knownClause = (id) => (catalog.clause_ids || []).includes(id);
  const knownLine = (id) => (catalog.line_ids || []).includes(id);

  path.push("settle_by_terms");
  if (settled && settled.settled) {
    if (!settled.clause_ids.every(knownClause)) return fail("a clause id is not in the charter party", { settled_by: "script" });
    const style = styleProblem(settled.reason, allowedNumbers);
    if (style) return fail(style, { settled_by: "script" });
    path.push("final_checks");
    return { result: { interval_id: interval.id, verdict: "OBSERVED", effect: settled.effect, clause_ids: settled.clause_ids, line_ids: settled.line_ids, reason: settled.reason, settled_by: "script", path, applies_on_demurrage: !!settled.applies_on_demurrage, suggestion: null, refused: null }, case: "observed" };
  }

  path.push("cp_branch", "definitions_branch", "port_branch", "precedence");
  if (!precedence || precedence.refused) return fail(precedence?.refused || "precedence did not run");
  const clauseIds = Array.isArray(precedence.clause_ids) ? precedence.clause_ids : [];
  const lineIds = [interval.start_line, interval.end_line];
  if (!clauseIds.every(knownClause)) return fail("a clause id is not in any rulebook");
  if (!lineIds.every(knownLine)) return fail("a log line id is not in the log");

  if (precedence.effect === null || precedence.effect === "ambiguous") {
    path.push("weigh_conflict", "reason_holds");
    const suggestion = weighed && holds === "supported" ? { effect: weighed.effect, clause_ids: weighed.clause_ids, sentences: weighed.sentences } : null;
    if (suggestion && !suggestion.clause_ids.every(knownClause)) return fail("the larger model cited a clause that does not exist", { settled_by: "agent" });
    path.push("final_checks");
    return { result: { interval_id: interval.id, verdict: "REVIEW", effect: null, clause_ids: clauseIds, line_ids: lineIds, reason: precedence.note, settled_by: suggestion ? "agent" : "none", path, applies_on_demurrage: false, suggestion, refused: null }, case: "review" };
  }

  path.push("write_reason");
  if (typeof reasonText !== "string" || !reasonText.trim()) return fail("no reason was written", { settled_by: "jev" });
  const style = styleProblem(reasonText, allowedNumbers);
  if (style) return fail(style, { settled_by: "jev" });
  path.push("final_checks");
  return { result: { interval_id: interval.id, verdict: "OBSERVED", effect: precedence.effect, clause_ids: clauseIds, line_ids: lineIds, reason: reasonText.trim(), settled_by: "jev", path, applies_on_demurrage: !!precedence.applies_on_demurrage, suggestion: null, refused: null }, case: "observed" };
}

function styleProblem(text, allowedNumbers) {
  if (/[—–]/.test(text)) return "the words use a long dash";
  if (/[\u{1F300}-\u{1FAFF}☀-➿]/u.test(text)) return "the words contain an emoji";
  if (/https?:\/\//i.test(text)) return "the words contain a link";
  if (HYPE.test(text)) return "the words use a promotional word";
  const stripped = text.replace(ID_PATTERN, "");
  const nums = stripped.match(/\d+(?:[.,]\d+)*/g) || [];
  const ok = new Set((allowedNumbers || []).map(String));
  for (const n of nums) if (!ok.has(n)) return "the words contain the number " + n + ", which is not in the facts";
  return null;
}

// This step does not route, so the graph takes the plain answer object (steps that route return a result and a case).
export default function finalChecks(input) {
  return finalChecksInner(input).result;
}
