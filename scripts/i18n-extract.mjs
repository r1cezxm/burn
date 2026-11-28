// Collects every t("…") literal from the frontend so the Ukrainian dictionary
// can be checked against the strings the app actually uses.
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const cyrillic = /[А-Яа-яЁёІіЇїЄєҐґ]/;
const found = new Set();

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full);
    else if (/\.(ts|tsx)$/.test(name) && !/\.test\./.test(name)) {
      const source = readFileSync(full, "utf8");
      for (const match of source.matchAll(/\bt\("((?:[^"\\]|\\.)*)"\)/g)) {
        const value = JSON.parse(`"${match[1]}"`);
        if (cyrillic.test(value)) found.add(value);
      }
    }
  }
}

walk("src");
const list = [...found].sort((a, b) => a.localeCompare(b, "ru"));
writeFileSync("scripts/i18n-strings.json", JSON.stringify(list, null, 2));
console.log(`strings: ${list.length}`);
