// Step 1 of the SERV graph "laydays-rule": settle an hour by the charter party's own terms, in code, with no model.
// A script step has no imports and no network, so this file stands alone. tests/unit/graphScripts.test.ts holds
// its mini clock to lib/laytime/clock.ts on every prefix of the demo voyage and on random voyages.
// An interval is settled only when no reading of the rulebooks could change the answer. Everything else is open
// and goes on to the three decisions.

const RUNNING_KINDS = ["arrival", "anchored", "free_pratique", "nor_tendered", "nor_accepted", "waiting", "pilot_on_board", "all_fast", "formalities", "inspection", "ops_commenced"];

export default function settleByTerms(input) {
  const { interval, terms, prior } = input;
  const open = (why) => ({ result: out(false, null, [], null, null, false, why), case: "open" });
  const out = (settled, effect, clauseIds, reason, rule, appliesOnDemurrage, openReason) => ({
    settled, effect, clause_ids: clauseIds, line_ids: [interval.start_line, interval.end_line], reason, rule,
    applies_on_demurrage: appliesOnDemurrage, open_reason: openReason,
  });
  const done = (effect, clauseIds, reason, rule, applies) => ({ result: out(true, effect, clauseIds, reason, rule, applies, ""), case: "settled" });

  if (!interval || !terms || !Array.isArray(prior)) return open("input_incomplete");
  if (!(interval.to > interval.from)) return open("empty_interval");

  // 1. Calendar. CP-1 excepts some days "unless used". Whether time was used is a reading, so such hours stay open.
  if (touchesExceptedWindow(interval.from, interval.to, terms.utc_offset_minutes, terms.holidays || [], terms.excepted_weekday_windows)) {
    return open("calendar_window");
  }

  // 2. Which cause, if any, stops the clock.
  const isStart = /_start$/.test(interval.kind);
  const isEnd = /_end$/.test(interval.kind);
  let rule = null;
  if (isStart) {
    rule = (terms.exceptions || []).find((e) => e.kind === interval.kind && (e.cause === interval.cause || e.cause === "*")) || null;
    if (!rule) return open("no_term_for_this_stoppage");
  } else if (!isEnd) {
    if (!RUNNING_KINDS.includes(interval.kind)) return open("kind_not_in_the_terms");
    if (interval.cause !== "none") return open("cause_outside_the_terms");
  }

  // 3. Where laytime stands at the start of this hour, as bounds, because earlier open hours are not known yet.
  const b = usedBounds(prior, terms.allowed_minutes, terms.commences_at, interval.from);
  const allowedHalf = terms.allowed_minutes * 2;
  const certainExpired = b.minHalf >= allowedHalf;
  const certainBefore = b.maxHalf < allowedHalf;

  if (!rule) {
    // Time runs. It counts before expiry (CP-1) and after expiry (CP-8), so the answer is the same either way.
    if (certainExpired) return done("counts", [terms.on_demurrage_clause], "Laytime had already ended when this hour began, so the hour counts as time on demurrage under " + terms.on_demurrage_clause + ".", "demurrage", false);
    return done("counts", [terms.running_clause], "No stoppage is recorded for this hour. Time runs and counts under " + terms.running_clause + ".", "running", false);
  }

  const cause = String(interval.cause).replace(/_/g, " ");
  const stops = rule.effect === "half" ? "counts at half rate" : "is excepted";
  if (certainBefore) {
    return done(rule.effect, [rule.clause_id], rule.clause_id + " applies to " + cause + ", and laytime had not ended when it began, so the hour " + stops + ".", "exception", !!rule.applies_on_demurrage);
  }
  if (certainExpired) {
    if (rule.applies_on_demurrage) {
      return done(rule.effect, [rule.clause_id], rule.clause_id + " applies to " + cause + " and also on demurrage, so the hour " + stops + " although laytime had ended.", "exception", true);
    }
    return done("counts", [terms.on_demurrage_clause, rule.clause_id], "Laytime had ended when this hour began and " + rule.clause_id + " does not apply on demurrage, so the hour counts under " + terms.on_demurrage_clause + ".", "demurrage", false);
  }
  // Laytime may or may not have ended: a clause that does not apply on demurrage could give two different answers.
  if (rule.applies_on_demurrage) {
    return done(rule.effect, [rule.clause_id], rule.clause_id + " applies to " + cause + " both before and after laytime ends, so the hour " + stops + ".", "exception", true);
  }
  return open("expiry_not_yet_certain");
}

function usedBounds(prior, allowedMinutes, commencesAt, until) {
  let minHalf = 0;
  let maxHalf = 0;
  const cap = allowedMinutes * 2;
  const ordered = [...prior].sort((a, b) => a.from - b.from);
  for (const p of ordered) {
    const from = Math.max(p.from, commencesAt);
    const to = Math.min(p.to, until);
    if (to <= from) continue;
    const span = to - from;
    const w = p.effect === "counts" ? 2 : p.effect === "half" ? 1 : p.effect === "excepted" ? 0 : null;
    if (w === null) { maxHalf += span * 2; } else { minHalf += span * w; maxHalf += span * w; }
    if (minHalf > cap) minHalf = cap;
    if (maxHalf > cap) maxHalf = cap;
  }
  return { minHalf, maxHalf };
}

// 1970-01-01 was a Thursday. dow: 0 Sunday to 6 Saturday.
function touchesExceptedWindow(from, to, offset, holidays, windows) {
  const w = windows || { saturday_from_minute: 720, sunday: true };
  const day0 = Math.floor((from + offset) / 1440);
  const day1 = Math.floor((to - 1 + offset) / 1440);
  for (let d = day0; d <= day1; d++) {
    const dayStart = d * 1440 - offset;
    const segFrom = Math.max(from, dayStart);
    const segTo = Math.min(to, dayStart + 1440);
    const dow = (((d + 4) % 7) + 7) % 7;
    const iso = isoDate(d);
    if (holidays.includes(iso)) return true;
    if (dow === 0 && w.sunday) return true;
    if (dow === 6 && w.saturday_from_minute !== null && w.saturday_from_minute !== undefined) {
      if (segTo > dayStart + w.saturday_from_minute && segFrom < dayStart + 1440) return true;
    }
  }
  return false;
}

function isoDate(epochDay) {
  const z = epochDay + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const y = yoe + era * 400;
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const m = mp < 10 ? mp + 3 : mp - 9;
  const yy = m <= 2 ? y + 1 : y;
  const p = (n) => String(n).padStart(2, "0");
  return yy + "-" + p(m) + "-" + p(d);
}
