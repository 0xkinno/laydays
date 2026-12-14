// Step "build_intervals" of the SERV graph "laydays-log": ordered events become intervals, in code.
// Same rules as buildTimeline in lib/laytime/intervals.ts: laytime starts at notice plus notice time or when
// operations begin, whichever is earlier; only the last completion ends the call; gaps are never filled.

const STATE_BREAKERS = ["remark", "other", "departure"];

export default function buildIntervals(input) {
  // Lines the small model read carry a local time as text; code turns it into minutes. A line with no usable time is left out.
  const read = (input.read_events || []).map((e) => ({ line_id: e.line_id, at_minutes: toMinutes(e.at, input.default_offset_minutes || 0), kind: e.kind, cause: e.cause || "none", source: "model" })).filter((e) => e.at_minutes !== null);
  const table = (input.events || []).map((e) => ({ line_id: e.line_id, at_minutes: toMinutes(e.at, input.default_offset_minutes || 0), kind: e.kind, cause: e.cause || "none", source: "table" })).filter((e) => e.at_minutes !== null);
  const evs = [...table, ...read].sort((a, b) => a.at_minutes - b.at_minutes);
  const nor = evs.find((e) => e.kind === "nor_tendered");
  const fp = evs.find((e) => e.kind === "free_pratique");
  const ops = evs.find((e) => e.kind === "ops_commenced");
  const done = [...evs].reverse().find((e) => e.kind === "ops_completed");
  if (!nor) return stop("no notice of readiness found in the log");
  if (!done) return stop("no completion of discharge found in the log");
  const byNotice = nor.at_minutes + input.notice_minutes;
  const commencesAt = ops ? Math.min(byNotice, ops.at_minutes) : byNotice;
  const norValid = !!fp && fp.at_minutes <= nor.at_minutes;
  const changing = evs.filter((e) => !STATE_BREAKERS.includes(e.kind) && e.at_minutes <= done.at_minutes && (e.kind !== "ops_completed" || e === done));
  const intervals = [];
  for (let i = 0; i < changing.length; i++) {
    const a = changing[i];
    const next = changing[i + 1];
    const to = next ? next.at_minutes : done.at_minutes;
    const from = Math.max(a.at_minutes, commencesAt);
    if (to <= from || a.kind === "ops_completed") continue;
    intervals.push({ id: "I" + String(intervals.length + 1).padStart(2, "0"), from, to, start_line: a.line_id, end_line: (next || done).line_id, kind: a.kind, cause: a.cause });
  }
  const gaps = [];
  if (intervals.length && intervals[0].from > commencesAt) gaps.push({ from: commencesAt, to: intervals[0].from });
  return { result: { intervals, commences_at: commencesAt, completed_at: done.at_minutes, nor_at: nor.at_minutes, nor_valid: norValid, gaps, read_by_model: read.length, refused: null }, case: gaps.length ? "has_gaps" : "ok" };
  function stop(why) { return { result: { intervals: [], commences_at: 0, completed_at: 0, nor_at: null, nor_valid: false, gaps: [], read_by_model: 0, refused: why }, case: "refused" }; }
}

function toMinutes(stamp, defaultOffset) {
  if (typeof stamp === "number" && Number.isFinite(stamp)) return stamp; // already minutes since the epoch (UTC)
  const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::\d{2})?(Z|[+-]\d{2}:?\d{2})?$/.exec(stamp || "");
  if (!m) return null;
  let off = defaultOffset;
  if (m[6] === "Z") off = 0;
  else if (m[6]) { const s = m[6][0] === "-" ? -1 : 1; const d = m[6].replace(/[^0-9]/g, ""); off = s * (+d.slice(0, 2) * 60 + +d.slice(2, 4)); }
  return Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) / 60000 - off;
}
