# laydays-answer

Reads the charterer's email against the stored record. Arithmetic is settled by code and never argued, readings are judged against the rulings already made, and only what needs thought reaches a person.

Runs: When the charterer's objections arrive.

Status: designed and tested here, not yet generated in the console. No graph id exists for it yet, and none is shown anywhere until the console gives one.

It is generated from `prompt.md`, `input.schema.json` and `output.schema.json` in this folder. The script steps run the files in `scripts/`, pasted in as they are.

## The steps (design)

| Step | Kind | Runs on | Reads | Returns | Why this kind |
| --- | --- | --- | --- | --- | --- |
| `quarantine_text` | script | no model | the email | untrusted lines and instruction flags | The email is data. Code marks it before any model reads it. |
| `extract_objections` | agent | gpt-6-luna, low effort | the quarantined text only | up to six objections | Free text into a list; the model never sees rulings or money. |
| `objection_cursor` | script | no model | objections | the next objection, or done | A loop inside a 50 visit budget. |
| `map_objection` | decision | Jev | one objection, the interval ids | an interval and a category | Which hour, and what kind of objection. |
| `recompute` | script | no model | arithmetic and calendar objections | upheld or rejected, with minutes and cents | Arithmetic is settled by code, never argued. |
| `judge_reading` | decision | Jev | a clause reading and the stored findings | concede, maintain or needs_meera | A judgement against a record already made. |
| `brief_meera` | agent | gpt-6.1-sol, medium effort | needs_meera objections only | a short brief for a person | Thought, for the human who decides. |
| `settlement_math` | script | no model | verdicts and cents | accepted and disputed cents that add up to the claim | Exactly the amounts the charterer's answer() call must carry. |
| `write_reply` | agent | gpt-6-luna, low effort | verdicts and amounts | the reply letter | Words only; numbers only from facts. |
| `final_checks` | script | no model | everything | the final answer; any number not in the facts refuses the letter | Code checks the answer. |

```mermaid
flowchart LR
  quarantine_text[script: quarantine_text] --> extract_objections
  extract_objections[agent: extract_objections] --> objection_cursor
  objection_cursor[script: objection_cursor] --> map_objection
  map_objection[decision: map_objection] --> recompute
  recompute[script: recompute] --> judge_reading
  judge_reading[decision: judge_reading] --> brief_meera
  brief_meera[agent: brief_meera] --> settlement_math
  settlement_math[script: settlement_math] --> write_reply
  write_reply[agent: write_reply] --> final_checks
```

## Files

| File | Characters | SHA-256 |
| --- | --- | --- |
| `scripts/final_checks.mjs` | 1524 | `3e07976c8598f9f41d9e5872c4d5e47ce922610b058e39e665a30d718f8368c3` |
| `scripts/objection_cursor.mjs` | 871 | `049fb4a445eccde1875a10ffa9f75dffc36d2d939818c604404a84e35e924488` |
| `scripts/quarantine.mjs` | 1287 | `b06ef512f913b940468554a6dcb29209af37a0dca15eb43e86497203a723b523` |
| `scripts/recompute.mjs` | 1788 | `4b2eaeecf48fa0cdbd49f62d58043941549c8366f8c568e3c484857e2ba4fac2` |
| `scripts/settlement_math.mjs` | 932 | `3aa0fcaa23eda92974915adf9506e16bd3eae3c1abb66148a3863fb8ee8bf570` |
| `prompt.md` | 5989 | `27505389ee322638d75673762dce0930ad1e2b971ea10ee3ee2f53af9118aaf4` |

After each paste into the console, read the text back from the editor and compare its length and hash with this table (`npx tsx scripts/graph-script-hash.ts` prints it).

## What we changed after SERV generated it

Nothing yet: the graph has not been generated.

## What the console shows

Nothing yet. Counts, models and ids are copied here from the console after generation.

## Measured

No console run yet. The scripts' behaviour is measured by the tests in `tests/unit/graphScripts.test.ts` and the replay harness in `proof/graph-runs/harness-share.json`, which are not Graph Sharding runs.
