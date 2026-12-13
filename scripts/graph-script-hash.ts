import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";

// After pasting a script into the console, read the text back from the editor and compare its length and SHA-256
// with this table. The code SERV runs must be the code our tests run.
for (const g of ["log", "rule", "claim", "answer"]) {
  for (const f of readdirSync(`graphs/${g}/scripts`).filter((x) => x.endsWith(".mjs")).sort()) {
    const text = readFileSync(`graphs/${g}/scripts/${f}`, "utf8");
    console.log(`${g.padEnd(7)} ${f.padEnd(24)} ${String(text.length).padStart(6)} chars  sha256 ${createHash("sha256").update(text).digest("hex")}`);
  }
  console.log(`${g.padEnd(7)} prompt.md${" ".repeat(15)} ${String(readFileSync(`graphs/${g}/prompt.md`, "utf8").length).padStart(6)} chars  sha256 ${createHash("sha256").update(readFileSync(`graphs/${g}/prompt.md`)).digest("hex")}`);
}
