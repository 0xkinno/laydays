# laydays-log

Turns a handwritten log into typed intervals. Stock phrases are read by a table in code; only unusual lines reach a small model.

Runs: Once per voyage, when a Statement of Facts is loaded.

Status: designed and tested here, not yet generated in the console. No graph id exists for it yet, and none is shown anywhere until the console gives one.

It is generated from `prompt.md`, `input.schema.json` and `output.schema.json` in this folder. The script steps run the files in `scripts/`, pasted in as they are.

## The steps (design)

| Step | Kind | Runs on | Reads | Returns | Why this kind |
| --- | --- | --- | --- | --- | --- |
| `parse_classify` | script | no model | the raw log | numbered lines, parsed times, untrusted marks, events from a phrase table, the unmatched lines | Numbering, time parsing and stock phrases are rules. |
| `read_unmatched` | agent | gpt-6-luna, low effort | the unmatched lines only | a time, a kind and a cause for each line | Free text from an unusual line needs reading, and the model never sees the charter party. |
| `build_intervals` | script | no model | events, notice time | ordered intervals, gaps, commencement | Ordering and gaps are arithmetic. |
| `log_fit` | decision | Jev | interval summary, gaps, untrusted lines | usable, usable_with_gaps or needs_meera | Whether a log can be ruled is a choice from a fixed list. |
| `assemble` | script | no model | the three results | the final answer | The answer is written by code in the schema's own shape. |

```mermaid
flowchart LR
  parse_classify[script: parse_classify] --> read_unmatched
  read_unmatched[agent: read_unmatched] --> build_intervals
  build_intervals[script: build_intervals] --> log_fit
  log_fit[decision: log_fit] --> assemble
```

## Files

| File | Characters | SHA-256 |
| --- | --- | --- |
| `scripts/assemble.mjs` | 697 | `fa374986267cd8359cd0cc10ad70fcc41a7e2bd974016a37de7d68eff79547da` |
| `scripts/build_intervals.mjs` | 3101 | `13a12a7b389214c5c2f3d4369daa493b491beb8e97442767b1d6235ad5808ab9` |
| `scripts/parse_classify.mjs` | 5818 | `ab4a3c26c04f3dfb7f524a6354ba6e011102ce0cb1b4c06c6248b885c908a6b5` |
| `prompt.md` | 4307 | `52ea9b00500f9162ab62ff974a9e54da4ccc2faa237b43812a17e04fb137e04d` |

After each paste into the console, read the text back from the editor and compare its length and hash with this table (`npx tsx scripts/graph-script-hash.ts` prints it).

## What we changed after SERV generated it

Nothing yet: the graph has not been generated.

## What the console shows

Nothing yet. Counts, models and ids are copied here from the console after generation.

## Measured

No console run yet. The scripts' behaviour is measured by the tests in `tests/unit/graphScripts.test.ts` and the replay harness in `proof/graph-runs/harness-share.json`, which are not Graph Sharding runs.
