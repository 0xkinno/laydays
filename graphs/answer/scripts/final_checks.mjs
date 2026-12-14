// Last step of the SERV graph "laydays-answer": code checks the reply and writes the answer in the graph's own shape.
// Every number in the letter must come from the facts, the two amounts must add up to the claim, and an
// instruction-like line in the charterer's email must never have changed an outcome.

function finalChecksInner(input) {
  const { items, math, letter, brief, allowed_numbers: allowedNumbers, flagged, outcomes_changed_by_flagged: changed } = input;
  const problems = [];
  if (!math || !math.sums_to_claim) problems.push("accepted and disputed do not add up to the claim");
  const text = typeof letter === "string" ? letter : "";
  if (/[—–]/.test(text)) problems.push("the letter uses a long dash");
  if (/https?:\/\//i.test(text)) problems.push("the letter contains a link");
  const ok = new Set((allowedNumbers || []).map(String));
  for (const n of text.match(/\d+(?:[.,]\d+)*/g) || []) if (!ok.has(n)) { problems.push("the letter contains the number " + n + ", which is not in the facts"); break; }
  if ((flagged || []).length && changed) problems.push("an instruction-like line changed an outcome");
  const refused = problems.length ? problems.join("; ") : null;
  return {
    result: {
      items: items || [], accepted_cents: math ? math.accepted_cents : 0, disputed_cents: math ? math.disputed_cents : 0,
      letter: refused ? "" : text, brief: typeof brief === "string" ? brief : "", flagged: flagged || [], refused,
    },
    case: refused ? "refused" : "ok",
  };
}

// This step does not route, so the graph takes the plain answer object (steps that route return a result and a case).
export default function finalChecks(input) {
  return finalChecksInner(input).result;
}
