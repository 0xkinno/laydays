# laydays-claim

Keeps the clock and the money, counts the days before the time bar, and checks the documents against the same bit mask the contract uses.

Runs: Once per voyage after the hours are ruled, and again when a document is added.

Status: designed and tested here, not yet generated in the console. No graph id exists for it yet, and none is shown anywhere until the console gives one.

It is generated from `prompt.md`, `input.schema.json` and `output.schema.json` in this folder. The script steps run the files in `scripts/`, pasted in as they are.

## The steps (design)

| Step | Kind | Runs on | Reads | Returns | Why this kind |
| --- | --- | --- | --- | --- | --- |
| `graph_clock` | script | no model | rulings, laytime allowed, rate | laytime used, the minute it ended, demurrage in cents | Money is code. Laydays recomputes it and refuses a claim if the two differ by one cent. |
| `bar_clock` | script | no model | completion of discharge, bar days, today | deadline, days left, barred | Dates are code. |
| `read_bar_clause` | agent | gpt-6-luna, low effort | the time bar clause only | the document types the clause demands | Reading a clause into a list. |
| `doc_cursor` | script | no model | provided documents | the next document, up to twelve | A loop inside a 50 visit budget. |
| `doc_kind` | decision | Jev | one document's name and first page | one of fifteen document kinds | Matching a document to a type is a choice from a fixed list. |
| `coverage` | script | no model | required list, matched documents | required and provided masks, missing list | Same bit encoding as LaydaysLedger, so graph and contract refuse the same claims. |
| `bar_strictness` | decision | Jev | the clause wording | strict, list_only or unclear | Unclear goes to a person. |
| `write_checklist` | agent | gpt-6-luna, low effort | coverage, days left | a short note for the analyst | Words only. |
| `final_checks` | script | no model | everything | presentable or not, with the reasons | Code decides whether the claim may leave the graph. |

```mermaid
flowchart LR
  graph_clock[script: graph_clock] --> bar_clock
  bar_clock[script: bar_clock] --> read_bar_clause
  read_bar_clause[agent: read_bar_clause] --> doc_cursor
  doc_cursor[script: doc_cursor] --> doc_kind
  doc_kind[decision: doc_kind] --> coverage
  coverage[script: coverage] --> bar_strictness
  bar_strictness[decision: bar_strictness] --> write_checklist
  write_checklist[agent: write_checklist] --> final_checks
```

## Files

| File | Characters | SHA-256 |
| --- | --- | --- |
| `scripts/bar_clock.mjs` | 601 | `58523a7acacd3e8dcb8404cb034dcdb8544f50d5435af023320b59e21e3f34fe` |
| `scripts/coverage.mjs` | 1147 | `3e06677f5a7f5a77bb5a442afb379a448a0cc8bddaff33910eea92b68e13dcf5` |
| `scripts/doc_cursor.mjs` | 907 | `fbddb031ff08bcf307409ad9f50a1d29ed6757d950d0c99d3470d4cc539fc8d8` |
| `scripts/final_checks.mjs` | 2334 | `264cdff43e96a7c87c01564162e663005cd25f524ba18be4d969fecc9b902c35` |
| `scripts/graph_clock.mjs` | 3091 | `83c4e242098bc85c272817ec0a7659ec3f583ec0e1b8c07713aca53cfac4174a` |
| `prompt.md` | 5667 | `85cf08b7fefce51b8eaae368d276cc25083d40831b85a90c0b463cdad2376b25` |

After each paste into the console, read the text back from the editor and compare its length and hash with this table (`npx tsx scripts/graph-script-hash.ts` prints it).

## What we changed after SERV generated it

Nothing yet: the graph has not been generated.

## What the console shows

Nothing yet. Counts, models and ids are copied here from the console after generation.

## Measured

No console run yet. The scripts' behaviour is measured by the tests in `tests/unit/graphScripts.test.ts` and the replay harness in `proof/graph-runs/harness-share.json`, which are not Graph Sharding runs.
