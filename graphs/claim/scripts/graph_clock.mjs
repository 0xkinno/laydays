// Step "graph_clock" of the SERV graph "laydays-claim": the laytime clock and the money, in code.
// Same rules as lib/laytime/clock.ts, counted in half minutes, rounded half up to the cent once on the total.
// The app never trusts this answer: it runs its own clock on the same rulings and the claim is not presentable
// unless both clocks agree to the cent (see lib/graphs/twoClocks.ts). Money here is integer cents in a number,
// which is exact for every amount this product can reach (rate times half minutes stays below 2^53).

function graphClockInner(input) {
  const allowedHalf = input.allowed_minutes * 2;
  const sorted = [...input.intervals].sort((a, b) => a.from - b.from);
  for (let i = 0; i < sorted.length; i++) {
    if (sorted[i].to < sorted[i].from) return refuse("interval " + sorted[i].id + " ends before it starts");
    if (i > 0 && sorted[i].from < sorted[i - 1].to) return refuse("interval " + sorted[i].id + " overlaps " + sorted[i - 1].id);
  }
  let usedHalf = 0;
  let demHalf = 0;
  let expiredAt = input.allowed_minutes === 0 ? input.commences_at : null;
  const lines = [];
  for (const iv of sorted) {
    const from = Math.max(iv.from, input.commences_at);
    const to = iv.to;
    if (to <= from) continue;
    let countedHalf = 0;
    let lineDemHalf = 0;
    let t = from;
    while (t < to) {
      const remaining = allowedHalf - usedHalf;
      if (remaining > 0) {
        const weight = iv.effect === "counts" ? 2 : iv.effect === "half" ? 1 : 0;
        if (weight === 0) { t = to; break; }
        const toExpiry = Math.ceil(remaining / weight);
        const span = Math.min(to - t, toExpiry);
        const take = Math.min(span * weight, remaining);
        usedHalf += take;
        countedHalf += take;
        t += span;
        if (usedHalf >= allowedHalf && expiredAt === null) expiredAt = t;
      } else {
        const stops = iv.effect === "excepted" && iv.applies_on_demurrage;
        const weight = stops ? 0 : iv.effect === "half" && iv.applies_on_demurrage ? 1 : 2;
        lineDemHalf += (to - t) * weight;
        t = to;
      }
    }
    demHalf += lineDemHalf;
    lines.push({ id: iv.id, laytime_used_minutes: (countedHalf - lineDemHalf) / 2, demurrage_minutes: lineDemHalf / 2 }); // per interval: minutes that used laytime and minutes on demurrage (the console schema allows these three fields)
  }
  const despatchHalf = usedHalf < allowedHalf ? allowedHalf - usedHalf : 0;
  const rate = input.rate_cents_per_day;
  const cents = (r, half) => { const n = r * half; const d = 5760; const a = 2 * n + 2880; return (a - (a % d)) / d; };
  return {
    result: {
      laytime_used_minutes: usedHalf / 2, expired_at: expiredAt, demurrage_minutes: demHalf / 2,
      demurrage_cents: cents(rate, demHalf), despatch_minutes: despatchHalf / 2,
      despatch_cents: input.despatch_half_rate ? cents(Math.floor(rate / 2), despatchHalf) : 0, lines, refused: null,
    },
    case: "ok",
  };
  function refuse(why) {
    return { result: { laytime_used_minutes: 0, expired_at: null, demurrage_minutes: 0, demurrage_cents: 0, despatch_minutes: 0, despatch_cents: 0, lines: [], refused: why }, case: "refused" };
  }
}

// This step does not route, so the graph takes the plain answer object (steps that route return a result and a case).
export default function graphClock(input) {
  return graphClockInner(input).result;
}
