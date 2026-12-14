// Last step of the SERV graph "laydays-claim": code checks the whole answer before it leaves the graph, and writes it.
// A claim is presentable only when the clock ran without a refusal, the time bar is open and every required document
// is present. The checklist note may only contain numbers that come from the facts. The result has exactly the shape
// of the graph's output schema, so SERV needs no extra model call to write the reply.

function finalChecksInner(input) {
  const { clock, bar, coverage, allowed_numbers: allowedNumbers } = input;
  // The word and the note may arrive bare or wrapped in an object; take either.
  const strictness = typeof input.strictness === "string" ? input.strictness : input.strictness && (input.strictness.strictness || input.strictness.case) || "unclear";
  const note = typeof input.note === "string" ? input.note : input.note && typeof input.note.note === "string" ? input.note.note : "";
  const problems = [];
  if (!clock || clock.refused) problems.push("the clock refused: " + (clock ? clock.refused : "it did not run"));
  if (bar && bar.barred) problems.push("the time bar has passed");
  if (coverage && !coverage.presentable) problems.push("missing documents: " + (Array.isArray(coverage.missing) ? coverage.missing : []).join(", "));
  if (strictness === "unclear") problems.push("the time bar clause is unclear and needs a person");
  let text = typeof note === "string" ? note : "";
  const toText = (x) => (typeof x === "string" ? x : "");
  if (/[—–]/.test(text)) { problems.push("the checklist note uses a long dash"); text = ""; }
  const ok = new Set((Array.isArray(allowedNumbers) ? allowedNumbers : allowedNumbers && typeof allowedNumbers === "object" ? Object.values(allowedNumbers) : []).map(String));
  for (const n of text.match(/\d+(?:[.,]\d+)*/g) || []) if (!ok.has(n)) { problems.push("the checklist note contains the number " + n + ", which is not in the facts"); text = ""; break; }
  const c = clock || {};
  return {
    result: {
      clock: {
        laytime_used_minutes: c.laytime_used_minutes || 0, expired_at: c.expired_at === undefined ? null : c.expired_at, demurrage_minutes: c.demurrage_minutes || 0,
        demurrage_cents: c.demurrage_cents || 0, despatch_minutes: c.despatch_minutes || 0, despatch_cents: c.despatch_cents || 0, refused: c.refused || null,
      },
      bar: { deadline_minutes: bar ? bar.deadline_minutes : 0, days_left: bar ? bar.days_left : 0, barred: bar ? bar.barred : false },
      coverage: { required_mask: coverage ? coverage.required_mask : 0, provided_mask: coverage ? coverage.provided_mask : 0, missing: coverage && Array.isArray(coverage.missing) ? coverage.missing : [], presentable: coverage ? coverage.presentable : false },
      strictness: strictness || "unclear", checklist: text, presentable: problems.length === 0, problems,
    },
    case: problems.length === 0 ? "presentable" : "not_presentable",
  };
}

// This step does not route, so the graph takes the plain answer object (steps that route return a result and a case).
export default function finalChecks(input) {
  return finalChecksInner(input).result;
}
