import { z } from "zod";

/** The final answer of each graph, as Laydays reads it. Strict: a graph that returns anything else is refused. */
export const SETTLED_BY = ["script", "jev", "agent", "none"] as const;

export const ruleAnswerZ = z.object({
  interval_id: z.string(),
  verdict: z.enum(["OBSERVED", "REVIEW"]),
  effect: z.enum(["counts", "excepted", "half"]).nullable(),
  clause_ids: z.array(z.string()),
  line_ids: z.array(z.string()),
  reason: z.string(),
  settled_by: z.enum(SETTLED_BY),
  path: z.array(z.string()),
  applies_on_demurrage: z.boolean(),
  suggestion: z.object({ effect: z.string(), clause_ids: z.array(z.string()), sentences: z.string() }).nullable(),
  refused: z.string().nullable(),
}).strict();
export type RuleAnswer = z.infer<typeof ruleAnswerZ>;

export const logAnswerZ = z.object({
  intervals: z.array(z.object({ id: z.string(), from: z.number().int(), to: z.number().int(), start_line: z.string(), end_line: z.string(), kind: z.string(), cause: z.string() })),
  commences_at: z.number().int(), completed_at: z.number().int(), nor_at: z.number().int().nullable(), nor_valid: z.boolean(),
  gaps: z.array(z.object({ from: z.number().int(), to: z.number().int() })),
  untrusted: z.array(z.object({ line_id: z.string(), reason: z.string() })),
  matched_by_table: z.number().int(), read_by_model: z.number().int(),
  fit: z.enum(["usable", "usable_with_gaps", "needs_meera"]),
  refused: z.string().nullable(),
}).strict();
export type LogAnswer = z.infer<typeof logAnswerZ>;

export const claimAnswerZ = z.object({
  clock: z.object({
    laytime_used_minutes: z.number(), expired_at: z.number().int().nullable(), demurrage_minutes: z.number(), demurrage_cents: z.number().int(),
    despatch_minutes: z.number(), despatch_cents: z.number().int(), refused: z.string().nullable(),
  }),
  bar: z.object({ deadline_minutes: z.number().int(), days_left: z.number().int(), barred: z.boolean() }),
  coverage: z.object({ required_mask: z.number().int(), provided_mask: z.number().int(), missing: z.array(z.string()), presentable: z.boolean() }),
  strictness: z.enum(["strict", "list_only", "unclear"]),
  checklist: z.string(),
  presentable: z.boolean(),
  problems: z.array(z.string()),
}).strict();
export type ClaimAnswer = z.infer<typeof claimAnswerZ>;

export const answerAnswerZ = z.object({
  items: z.array(z.object({ interval_id: z.string(), category: z.string(), status: z.enum(["conceded", "maintained", "needs_meera", "upheld", "rejected"]), why: z.string() })),
  accepted_cents: z.number().int(), disputed_cents: z.number().int(), letter: z.string(), brief: z.string(), flagged: z.array(z.string()),
  refused: z.string().nullable(),
}).strict();
export type AnswerAnswer = z.infer<typeof answerAnswerZ>;

/* ---------- Run inputs. A run whose input does not match is reshaped by an extra model call, so we send exactly these. ---------- */
const clauseZ = z.object({ id: z.string(), title: z.string(), text: z.string() });
export const termsZ = z.object({
  allowed_minutes: z.number().int(), commences_at: z.number().int(), running_clause: z.string(), on_demurrage_clause: z.string(),
  utc_offset_minutes: z.number().int(),
  excepted_weekday_windows: z.object({ saturday_from_minute: z.number().int().nullable(), sunday: z.boolean() }),
  holidays: z.array(z.string()),
  exceptions: z.array(z.object({ kind: z.string(), cause: z.string(), effect: z.enum(["excepted", "half"]), clause_id: z.string(), applies_on_demurrage: z.boolean() })),
  demurrage_clause_ids: z.array(z.string()),
});
export const ruleInputZ = z.object({
  interval: z.object({ id: z.string(), from: z.number().int(), to: z.number().int(), kind: z.string(), cause: z.string(), start_line: z.string(), end_line: z.string(), text: z.string() }),
  terms: termsZ,
  prior: z.array(z.object({ id: z.string(), from: z.number().int(), to: z.number().int(), effect: z.enum(["counts", "excepted", "half"]).nullable() })),
  cp_clauses: z.array(clauseZ), definitions: z.array(clauseZ), port_rules: z.array(clauseZ),
  log_lines: z.array(z.object({ id: z.string(), text: z.string() })),
  catalog: z.object({ clause_ids: z.array(z.string()), line_ids: z.array(z.string()) }),
  allowed_numbers: z.array(z.string()),
});
export const logInputZ = z.object({ raw_log: z.string(), default_offset_minutes: z.number().int(), notice_minutes: z.number().int() });
export const claimInputZ = z.object({
  allowed_minutes: z.number().int(), commences_at: z.number().int(), rate_cents_per_day: z.number().int(), despatch_half_rate: z.boolean(),
  intervals: z.array(z.object({ id: z.string(), from: z.number().int(), to: z.number().int(), effect: z.enum(["counts", "excepted", "half"]), applies_on_demurrage: z.boolean() })),
  completion_minutes: z.number().int(), bar_days: z.number().int(), now_minutes: z.number().int(),
  required: z.array(z.object({ key: z.string(), bit: z.number().int() })),
  documents: z.array(z.object({ name: z.string(), first_page: z.string(), sha256: z.string() })),
  clause_text: z.string(),
});
export const answerInputZ = z.object({
  email: z.string(),
  claim_cents: z.number().int(),
  rate_cents_per_day: z.number().int(),
  intervals: z.array(z.object({ id: z.string(), effect: z.string(), text: z.string(), from: z.number().int(), to: z.number().int(), cents: z.number().int(), clock_minutes: z.number(), statement_minutes: z.number(), calendar_note: z.string(), rulings_run_id: z.string().nullable() })),
  allowed_numbers: z.array(z.string()),
});
