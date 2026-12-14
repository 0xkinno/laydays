// Step "settlement_math" of the SERV graph "laydays-answer": the amount the charterer accepts and the amount in dispute, in code.
// Money is integer cents and no model sees a cent. Items with a stored hour are grouped by that hour: its original
// share counts once, with the last upheld correction. A share is accepted only when the charterer said so, nobody
// disputed it and nothing about it was conceded.

const SAFE = 9007199254740991;

function text(cents) {
  const neg = cents < 0;
  const a = Math.abs(cents);
  const whole = Math.floor(a / 100);
  const frac = String(a % 100).padStart(2, "0");
  return (neg ? "-" : "") + whole + "." + frac;
}

export default function settlementMath(input) {
  const claim = input.claim_cents;
  const items = Array.isArray(input.items) ? input.items : [];
  const groups = new Map();
  for (const it of items) {
    if (it.interval_id === null || it.interval_id === undefined) continue;
    let g = groups.get(it.interval_id);
    if (!g) { g = { cents: it.cents, correction: 0, accepts: false, disputes: false, conceded: false }; groups.set(it.interval_id, g); }
    if (it.status === "upheld") g.correction = it.difference_cents;
    if (it.stance === "accepts") g.accepts = true;
    if (it.stance === "disputes") g.disputes = true;
    if (it.status === "conceded") g.conceded = true;
  }
  let accepted = 0;
  let conceded = 0;
  for (const g of groups.values()) {
    const adjusted = g.cents + g.correction;
    if (g.accepts && !g.disputes && !g.conceded) accepted += adjusted;
    if (g.conceded) conceded += g.cents;
    else if (g.correction < 0) conceded += -g.correction;
  }
  const disputed = claim - accepted;
  const ok = Number.isSafeInteger(claim) && Number.isSafeInteger(accepted) && Number.isSafeInteger(disputed) && Number.isSafeInteger(conceded)
    && Math.abs(accepted) <= SAFE && Math.abs(disputed) <= SAFE && accepted + disputed === claim;
  const math = ok
    ? { claim_cents: claim, accepted_cents: accepted, disputed_cents: disputed, conceded_cents: conceded, sums_to_claim: true, accepted_amount_text: text(accepted), disputed_amount_text: text(disputed) }
    : { claim_cents: claim, accepted_cents: 0, disputed_cents: claim, conceded_cents: 0, sums_to_claim: false, accepted_amount_text: "0.00", disputed_amount_text: Number.isSafeInteger(claim) ? text(claim) : "0.00" };
  return {
    math,
    items: items.map((i) => ({ interval_id: i.interval_id === null || i.interval_id === undefined ? "unknown" : i.interval_id, category: i.category, status: i.status, why: i.why })),
  };
}
