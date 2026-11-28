// Reports Russian strings the app uses that the Ukrainian dictionary misses.
import { readFileSync } from "node:fs";

const used = JSON.parse(readFileSync("scripts/i18n-strings.json", "utf8"));
const source = readFileSync("src/i18n.uk.ts", "utf8");
const keys = new Set(
  [...source.matchAll(/^ {2}"((?:[^"\\]|\\.)*)":/gm)].map((m) => JSON.parse(`"${m[1]}"`)),
);
const missing = used.filter((text) => !keys.has(text));
console.log(`strings ${used.length}, translated ${keys.size}, missing ${missing.length}`);
for (const text of missing) console.log(`  ${text}`);
