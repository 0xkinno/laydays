# Console steps for the Graph Sharding round

Only the account owner can do these, because graphs are generated in the SERV console and there is no public API that creates one. Everything else is already in the repository.

## 0. Before anything

1. Confirm `SERV_API_KEY` in Vercel and in `.env.local` belongs to the account that has Graph Sharding beta access and the credit.
2. Redeem the round's credit code in console.openserv.ai if the balance does not show it. Do not paste the code anywhere public.
3. Read the balance and write it down. Each run is checked against the most it could cost, so keep the balance above a few dollars while testing.

## 1. Generate each graph (four times: log, rule, claim, answer)

1. Console, Graphs, New graph.
2. Paste the whole of `graphs/<name>/prompt.md` as the prompt.
3. Under Input schema choose Custom and paste `graphs/<name>/input.schema.json`. Under Output schema choose Custom and paste `graphs/<name>/output.schema.json`.
4. Name it exactly `laydays-log`, `laydays-rule`, `laydays-claim` or `laydays-answer`.
5. Wait a few minutes for generation. Send the agent a screenshot of the canvas.

## 2. Fix what generation got different from the design

Open each step and compare with the table in `graphs/<name>/graph.md`. Fix in place (so the id is kept), do not click Regenerate:
- Step kind (script, decision, agent) as in the table.
- Decision steps: goal and the case list as in `prompt.md`.
- Models: Jev on decisions (the console fixes this), `gpt-6-luna` low effort on small agents, `gpt-6.1-sol` medium effort on `weigh_conflict` and `brief_meera`. If the console offers a newer Sol, say so and the agent will measure it.

## 3. Paste the scripts

For each script step, Details, Code, paste `graphs/<name>/scripts/<step>.mjs`. Then read the text back from the editor and compare its character count with `npx tsx scripts/graph-script-hash.ts`. If the console has a test suite button for a script, run it and send a screenshot.

## 4. Send the agent

- The four `gr_` ids (they are not secrets, but do not post them).
- Any spec export the console offers.
- Screenshots: each graph's canvas, one run's Runs panel, one node heatmap per graph.
- The balance before and after the proof batch.

## 5. Then the agent does

Set the four ids in Vercel, run the graphs on the demo voyage and the court cases, record every run id, write `graphs/*/console.json`, update the README figures, and prepare the post.

## 6. Post and submit

Post on X showing the console and the graph submission (`THREAD_GRAPH_SHARDING.md`), then send the round's form (`SUBMISSION_OPENSERV_EXPANSION.md`).
