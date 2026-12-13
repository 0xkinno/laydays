# The four Laydays graphs

| Graph | Runs | Folder |
|---|---|---|
| `laydays-log` | once per voyage | [`log/`](log) |
| `laydays-rule` | once per interval, in order | [`rule/`](rule) |
| `laydays-claim` | once per voyage after the hours are ruled | [`claim/`](claim) |
| `laydays-answer` | when the charterer's objections arrive | [`answer/`](answer) |

Each folder holds `prompt.md` (the text SERV generates the graph from), `input.schema.json` and `output.schema.json` (written by `scripts/graph-schemas.ts` from the zod schemas the app validates with), `scripts/*.mjs` (the code the script steps run, pasted in as they are) and `graph.md` (written by `scripts/graph-docs.ts`).

## How they compose in one claim

```mermaid
flowchart LR
  SOF[Statement of Facts] --> G1[laydays-log]
  G1 -->|intervals| G2[laydays-rule, once per interval]
  G2 -->|rulings| CLK[Laydays' own clock]
  G2 -->|rulings| G3[laydays-claim]
  G3 -->|graph clock| CHK{two clocks agree to the cent?}
  CLK --> CHK
  CHK -->|yes| MEERA[a person rules the REVIEW hours and signs]
  MEERA -->|digest format 2, with graph and run per hour| LEDGER[LaydaysLedger on Base]
  DAN[charterer's objections] --> G4[laydays-answer]
  G2 -->|stored record| G4
  G4 --> DANSIGN[the charterer signs answer onchain]
```

## Facts from the console's Graphs guide that shaped this

- A graph is called like a model: `POST /responses` with the `gr_` id as `model` and the run input as JSON in `instructions`. The run id is in the `x-openserv-request-id` header.
- A run stops after 50 visits and steps run one at a time, never in parallel. So the rule graph runs once per interval, and the two loops (documents, objections) are capped at 12 and 6.
- A script step runs JavaScript in a sandbox with no network, no files and no imports, and exports a default function that returns the output, or `{ result, case }` when the step routes.
- Decision steps always run on Jev and answer only with booleans and string enums.
- A run whose input does not match the input schema is reshaped by an extra model call, and a custom output schema that differs from the one in the request returns 400. Laydays sends exactly the input shape and no output schema.
- Streaming is refused with 400. A balance too low for the most a run could cost returns 402. Regenerating a graph gives a new id and archives the old one, which then returns 404.
- Shadow, Doctor and Replay in the console change a step in place and keep the graph id, which is how a single step gets improved and measured.

## Regenerating

1. Generate each graph from its `prompt.md` and schemas (see `CONSOLE_STEPS.md` in the repository root).
2. Compare what the console built with the design table in `graph.md`. Fix kinds, goals, criteria and models in place so the id stays.
3. Paste the script files. Read each back from the editor and compare length and SHA-256 with `npx tsx scripts/graph-script-hash.ts`.
4. Put the ids in the environment as `LAYDAYS_GRAPH_LOG`, `LAYDAYS_GRAPH_RULE`, `LAYDAYS_GRAPH_CLAIM` and `LAYDAYS_GRAPH_ANSWER`, and write what the console shows into `graphs/<name>/console.json`, then run `npx tsx scripts/graph-docs.ts`.
