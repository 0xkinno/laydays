// Step "recompute" of the SERV graph "laydays-answer": arithmetic and calendar objections are settled by code, never argued.
// The charterer names a figure for one hour. Code compares it with what the clock gives that hour and with what
// the statement showed. An objection is upheld only when the charterer's figure is the clock's and the statement
// showed something else. Input numbers come from the stored statement and the clock, never from the email.

function recomputeInner(input) {
  const { objection, interval, rate_cents_per_day: rate } = input;
  const out = (verdict, minutes, cents, why) => ({ result: { verdict, recomputed_minutes: minutes, difference_cents: cents, why }, case: verdict });
  if (objection.category === "arithmetic") {
    const claimed = objection.claimed_minutes;
    if (claimed === null || claimed === undefined) return out("rejected", interval.clock_minutes, 0, "no figure was named, so nothing can be recomputed");
    if (claimed === interval.clock_minutes && interval.statement_minutes !== interval.clock_minutes) {
      const diff = Math.abs(interval.statement_minutes - interval.clock_minutes);
      return out("upheld", interval.clock_minutes, Math.floor((2 * diff * rate + 1440) / 2880), "the statement showed a different figure from the clock");
    }
    return out("rejected", interval.clock_minutes, 0, "the statement figure matches the clock");
  }
  if (objection.category === "calendar") {
    const note = interval.calendar_note || "";
    return out(note ? "upheld" : "rejected", interval.clock_minutes, 0, note ? "the stored calendar says: " + note : "the stored calendar has no note for this day");
  }
  return out("rejected", interval.clock_minutes, 0, "this objection is not about arithmetic or the calendar");
}

// This step does not route, so the graph takes the plain answer object (steps that route return a result and a case).
export default function recompute(input) {
  return recomputeInner(input).result;
}
