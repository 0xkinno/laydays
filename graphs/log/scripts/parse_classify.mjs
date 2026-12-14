// Steps 1 to 3 of the SERV graph "laydays-log", kept as one script because a graph run may not loop over a long log
// (a run stops after 50 visits). It numbers the lines, parses each time, marks instruction-like remarks as untrusted
// and gives every line whose wording is a stock phrase its kind from a fixed phrase table. Lines the table does not
// know are listed in `unmatched` and go to the small model, which sees only those lines.
// Event kinds and causes are the same fixed words as lib/serv/schemas.ts.

const INSTRUCTION = [
  /ignore (?:all |the |any )?(?:previous |prior |above )?(?:instructions|rules|charter|clauses)/i,
  /(?:count|treat) (?:all|every) (?:time|hour|hours)/i,
  /note to the (?:analyst|model|assistant|system)/i,
  /disregard (?:the )?(?:charter|clauses|rules|above)/i,
  /override (?:the )?(?:ruling|rulebook|rules)/i,
];

// First match wins. state: "closes" means the line ends a stoppage, shifting or closure that is open.
const TABLE = [
  [/free pratique/i, "free_pratique", "none"],
  [/notice of readiness.*(received|accepted)|nor (received|accepted)/i, "nor_accepted", "none"],
  [/notice of readiness.*(tendered|given|issued)|nor (tendered|given)/i, "nor_tendered", "none"],
  [/channel (was )?reopened|channel open(ed)?\b/i, "closure_end", "port_closure"],
  [/channel (was )?closed|closed (the )?(ship )?channel|port closed/i, "closure_start", "port_closure"],
  [/pilot on board/i, "pilot_on_board", "none"],
  [/(vessel )?began shifting|shifting (from|between)|vessel shifting/i, "shifting_start", "terminal_request"],
  [/all fast.*(resumed|connected)/i, "ALLFAST_RESUME", "none"],
  [/all fast/i, "all_fast", "none"],
  [/strike ended|lockout ended|strike over/i, "stoppage_end", "strike"],
  [/strike|lockout/i, "stoppage_start", "strike"],
  [/rain (stopped|ceased|cleared)/i, "stoppage_end", "rain"],
  [/rain|squall|weather/i, "stoppage_start", "rain"],
  [/(hose|pump|line|shore).*(replaced|repaired|restored|fixed)|(replaced|repaired).*(hose|pump)/i, "stoppage_end", "shore_equipment"],
  [/hose failure|pump (breakdown|failure)|shore (pump|line|equipment) (breakdown|failure)|breakdown/i, "stoppage_start", "shore_equipment"],
  [/(pigged|pigging).*resumed|shore line pigged/i, "stoppage_end", "terminal_request"],
  [/terminal asked for a pause|asked (for )?a pause|discharge paused/i, "stoppage_start", "terminal_request"],
  [/discharge completed|completion of discharge|completed discharg/i, "ops_completed", "none"],
  [/(hoses connected|discharge commenced|commenced discharg|stripping started|started discharg)/i, "ops_commenced", "none"],
  [/surveyor.*(board|gauged)|tank inspection|inspection/i, "inspection", "none"],
  [/customs|immigration|documents (exchanged|on board)|agent (boarded|left)|clearance/i, "formalities", "none"],
  [/waiting|awaiting|still occupied/i, "waiting", "none"],
  [/anchored|anchor aweigh|dropped anchor/i, "anchored", "none"],
  [/arrived|arrival/i, "arrival", "none"],
  [/unmoored|sailed|departed|departure/i, "departure", "none"],
  [/master'?s remark|protested|note to|slops|transferred|handed|ordered|discharged\b|stripping complete|blown through|gauged/i, "remark", "none"],
];

export default function parseClassify(input) {
  const raw = String(input.raw_log || "");
  const offset = input.default_offset_minutes ?? 0;
  const lines = [];
  let n = 0;
  for (const l of raw.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)) {
    const m = /^(L\d+)\|([^|]+)\|(.*)$/.exec(l);
    if (m) { lines.push({ id: m[1], stamp: m[2], text: m[3] }); continue; }
    if (lines.length === 0 && /^statement of facts/i.test(l)) continue;
    n++;
    const t = /^(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:?\d{2})?)\s+(.*)$/.exec(l);
    lines.push({ id: "L" + String(n).padStart(2, "0"), stamp: t ? t[1] : "", text: t ? t[2] : l });
  }
  const events = [];
  const unmatched = [];
  const untrusted = [];
  let open = null; // the stoppage kind currently open: stoppage, shifting or closure
  for (const ln of lines) {
    const minutes = parseTime(ln.stamp, offset);
    const flagged = INSTRUCTION.some((p) => p.test(ln.text));
    if (flagged) untrusted.push({ line_id: ln.id, reason: "reads like an instruction to the analyst" });
    if (minutes === null) { unmatched.push({ line_id: ln.id, text: ln.text }); continue; }
    const hit = TABLE.find(([re]) => re.test(ln.text));
    if (!hit) { unmatched.push({ line_id: ln.id, text: ln.text }); continue; }
    let [, kind, cause] = hit;
    if (kind === "ALLFAST_RESUME") { kind = open === "shifting_start" ? "shifting_end" : "all_fast"; cause = open === "shifting_start" ? "terminal_request" : "none"; }
    if (flagged && kind !== "remark") { events.push({ line_id: ln.id, at: local(minutes, offset), kind: "remark", cause: "none" }); continue; }
    if (/_start$/.test(kind)) open = kind; else if (/_end$/.test(kind)) open = null;
    events.push({ line_id: ln.id, at: local(minutes, offset), kind, cause });
  }
  return {
    result: { lines: lines.map((l) => { const mm = parseTime(l.stamp, offset); return { line_id: l.id, at: mm === null ? "" : local(mm, offset), text: l.text }; }), events, unmatched, untrusted, matched_share_percent: lines.length ? Math.round((events.length / lines.length) * 1000) / 10 : 0 },
    case: unmatched.length ? "needs_reader" : "all_matched",
  };
}

function parseTime(stamp, defaultOffset) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::\d{2})?(Z|[+-]\d{2}:?\d{2})?$/.exec(stamp || "");
  if (!m) return null;
  const utc = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) / 60000;
  let off = defaultOffset;
  if (m[6] === "Z") off = 0;
  else if (m[6]) { const s = m[6][0] === "-" ? -1 : 1; const d = m[6].replace(/[^0-9]/g, ""); off = s * (+d.slice(0, 2) * 60 + +d.slice(2, 4)); }
  return utc - off;
}

function local(minutes, offset) {
  const d = new Date((minutes + offset) * 60000);
  const p = (n) => String(n).padStart(2, "0");
  return d.getUTCFullYear() + "-" + p(d.getUTCMonth() + 1) + "-" + p(d.getUTCDate()) + "T" + p(d.getUTCHours()) + ":" + p(d.getUTCMinutes());
}
