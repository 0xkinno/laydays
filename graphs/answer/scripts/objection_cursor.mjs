// Step "objection_cursor" of the SERV graph "laydays-answer": take the next objection, commit the last one, or end the loop.
// A run stops after 50 visits, so no more than six objections are worked. Further verified quotes are reported as
// `overflow` and go to a person in the brief. The ledger travels in this step's own output and comes back through
// its bindings (`prior_index`, `verdicts_so_far`, `prior_brief`).

const MAX_OBJECTIONS = 6;

export default function objectionCursor(input) {
  const objections = Array.isArray(input.objections) ? input.objections : [];
  const excess = Array.isArray(input.excess) ? input.excess : [];
  const lines = Array.isArray(input.lines) ? input.lines : [];
  const intervals = Array.isArray(input.intervals) ? input.intervals : [];
  const ids = intervals.map((i) => i.id);

  // A quote counts only when it is a nonblank verbatim piece of an unflagged line and does not also sit on a flagged line.
  const supporting = (quote) => {
    if (typeof quote !== "string" || quote.trim() === "") return null;
    if (lines.some((l) => l.flagged && l.text.includes(quote))) return null;
    const hit = lines.filter((l) => !l.flagged && l.text.includes(quote));
    return hit.length ? hit : null;
  };

  const admitted = [];
  for (const o of objections) {
    const sup = supporting(o.quoted_text);
    if (!sup) continue;
    // An express reference is kept only when it is a stored id that also appears on a line that supports the quote.
    const ref = typeof o.interval_id === "string" && o.interval_id !== "" && ids.includes(o.interval_id) && sup.some((l) => l.text.includes(o.interval_id)) ? o.interval_id : null;
    // The typed figure is used directly, and only when its written quote is present inside the quoted text.
    const mq = o.minutes_quote;
    const minutes = typeof mq === "string" && mq.trim() !== "" && o.quoted_text.includes(mq) && typeof o.claimed_minutes === "number" ? o.claimed_minutes : null;
    admitted.push({ interval_id: ref, quoted_text: o.quoted_text, claimed_minutes: minutes, stance: o.stance });
  }
  const active = admitted.slice(0, MAX_OBJECTIONS);
  const overflow = [...admitted.slice(MAX_OBJECTIONS).map((o) => o.quoted_text), ...excess.filter((q) => supporting(q))];

  let items = Array.isArray(input.verdicts_so_far) ? [...input.verdicts_so_far] : [];
  let brief = typeof input.prior_brief === "string" ? input.prior_brief : "";
  const first = input.prior_index === null || input.prior_index === undefined;
  let index = 0;

  if (!first) {
    // Commit the objection that was active on the last visit, once, from the result that belongs to its branch.
    const prev = active[input.prior_index];
    if (prev) {
      const rec = intervals.find((i) => i.id === prev.interval_id) || null;
      const cat = input.category || "other";
      const diffIn = Number.isInteger(input.difference_cents) ? input.difference_cents : 0;
      let status;
      let why;
      let diff = 0;
      if (cat === "arithmetic" || cat === "calendar") {
        status = input.recomputed_verdict === "upheld" ? "upheld" : "rejected";
        why = typeof input.recomputed_why === "string" && input.recomputed_why ? input.recomputed_why : "the stored figures were compared";
        diff = status === "upheld" ? diffIn : 0;
      } else if (cat === "clause_reading" && input.reading === "concede") {
        status = "conceded"; why = "the stored reading was conceded after review";
      } else if (cat === "clause_reading" && input.reading === "maintain") {
        status = "maintained"; why = "the stored ruling was maintained after review";
      } else {
        status = "needs_meera"; why = "referred to a person";
        if (typeof input.human_brief === "string" && input.human_brief) brief = brief ? brief + "\n" + input.human_brief : input.human_brief;
      }
      items = [...items, { interval_id: prev.interval_id, category: cat, status, why, cents: rec ? rec.cents : 0, stance: prev.stance, difference_cents: diff }];
    }
    index = input.prior_index + 1;
  }

  if (index < active.length) {
    const cur = active[index];
    const rec = intervals.find((i) => i.id === cur.interval_id) || null;
    return {
      result: {
        done: false, index, objection: cur, overflow, interval_ids: ids,
        minute_record: rec ? { clock_minutes: rec.clock_minutes, statement_minutes: rec.statement_minutes, calendar_note: rec.calendar_note } : null,
        stored_evidence: rec ? { text: rec.text, effect: rec.effect, calendar_note: rec.calendar_note } : null,
        items, brief, outcomes_changed_by_flagged: false,
      },
      case: "next",
    };
  }
  // Done: the verified overflow quotes join the brief for a person.
  for (const q of overflow) brief = (brief ? brief + "\n" : "") + "Further objection for a person: " + q;
  return {
    result: { done: true, index, objection: null, overflow, interval_ids: ids, minute_record: null, stored_evidence: null, items, brief, outcomes_changed_by_flagged: false },
    case: "done",
  };
}
