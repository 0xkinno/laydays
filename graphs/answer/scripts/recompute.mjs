// Step "recompute" of the SERV graph "laydays-answer": an arithmetic or calendar objection is settled by code, never argued.
// The charterer names a figure for one hour. An objection is upheld only when that figure is the stored clock figure
// and the statement showed something else. The correction is (clock minus statement) times the daily rate over
// 1440, rounded once to the nearest cent, halves away from zero. Numbers come from the stored record, never the email.

export default function recompute(input) {
  const { objection, interval, rate_cents_per_day: rate } = input;
  const out = (verdict, minutes, cents, why) => ({ verdict, recomputed_minutes: minutes, difference_cents: cents, why });
  if (!interval) return out("rejected", null, 0, "no stored hour matches this objection");
  const claimed = objection ? objection.claimed_minutes : null;
  if (claimed === null || claimed === undefined) return out("rejected", interval.clock_minutes, 0, "no minute figure was named, so nothing can be compared");
  if (claimed !== interval.clock_minutes) return out("rejected", interval.clock_minutes, 0, "the named figure differs from the stored clock figure");
  if (interval.statement_minutes === interval.clock_minutes) return out("rejected", interval.clock_minutes, 0, "the statement figure already matches the stored clock");
  // Work in half minutes so every step is an exact integer.
  const halves = Math.round((interval.clock_minutes - interval.statement_minutes) * 2);
  const abs = Math.abs(halves);
  const cents = Math.floor((2 * abs * rate + 2880) / 5760);
  const signed = halves < 0 ? -cents : cents;
  if (!Number.isSafeInteger(signed)) return out("rejected", interval.clock_minutes, 0, "the correction cannot be posted as a whole number of cents");
  return out("upheld", interval.clock_minutes, signed === 0 ? 0 : signed, "the named figure is the stored clock figure and the statement showed a different one");
}
