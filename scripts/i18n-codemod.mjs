// Walks the frontend sources and routes every user-visible Russian string
// through `t()` so the dictionary in src/i18n.uk.ts can translate it.
// Run with: node scripts/i18n-codemod.mjs [--dry]
import { readFileSync, writeFileSync } from "node:fs";
import { readdirSync, statSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import ts from "typescript";

const root = "src";
const dry = process.argv.includes("--dry");
const skip = new Set(["src/i18n.ts", "src/i18n.uk.ts", "src/preview.tsx", "src/types.ts"]);
const cyrillic = /[А-Яа-яЁёІіЇїЄєҐґ]/;

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (/\.(ts|tsx)$/.test(name) && !/\.test\.(ts|tsx)$/.test(name)) out.push(full);
  }
  return out;
}

function quote(text) {
  return JSON.stringify(text);
}

function wrap(node, source, edits, seen) {
  if (seen.has(node.pos)) return;
  const parent = node.parent;
  if (!parent) return;
  if (ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent)) return;
  if (ts.isExternalModuleReference(parent)) return;
  if (ts.isPropertyAssignment(parent) && parent.name === node) return;
  if (ts.isPropertySignature(parent) && parent.name === node) return;
  if (ts.isMethodDeclaration(parent) && parent.name === node) return;
  if (ts.isEnumMember(parent) && parent.name === node) return;
  if (ts.isJsxAttribute(parent) && parent.name === node) return;
  if (ts.isCallExpression(parent) && parent.expression.getText(source) === "t") return;

  let text;
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    text = node.text;
    if (!cyrillic.test(text)) return;
    seen.add(node.pos);
    const attribute = ts.isJsxAttribute(parent) && parent.initializer === node;
    const replacement = attribute ? `{t(${quote(text)})}` : `t(${quote(text)})`;
    edits.push({ start: node.getStart(source), end: node.getEnd(), text: replacement });
    return;
  }

  if (ts.isJsxText(node)) {
    if (!cyrillic.test(node.text)) return;
    // JSX folds the newlines and indentation of a wrapped line into one space,
    // so the string handed to the dictionary is the collapsed text either way.
    const multiline = node.text.includes("\n");
    const trimmed = multiline
      ? node.text.replace(/\s+/g, " ").trim()
      : node.text.trim();
    if (!trimmed) return;
    const lead = !multiline && node.text.startsWith(" ") ? '{" "}' : "";
    const tail = !multiline && node.text.endsWith(" ") ? '{" "}' : "";
    seen.add(node.pos);
    edits.push({
      start: node.pos,
      end: node.getEnd(),
      text: `${lead}{t(${quote(trimmed)})}${tail}`,
    });
  }
}

const touched = [];
for (const file of walk(root)) {
  if (skip.has(file.split(sep).join("/"))) continue;
  const source = readFileSync(file, "utf8");
  if (!cyrillic.test(source)) continue;
  const script = ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const edits = [];
  const seen = new Set();
  const visit = (node) => {
    wrap(node, script, edits, seen);
    node.forEachChild(visit);
  };
  visit(script);
  if (edits.length === 0) continue;

  // Add the import once per file, after the last existing import.
  const target = relative(dirname(file), join(root, "i18n")).split(sep).join("/");
  const spec = target.startsWith(".") ? target : `./${target}`;
  const already = /from\s+["'][^"']*\/i18n["']/.test(source);
  if (!already) {
    const imports = script.statements.filter(ts.isImportDeclaration);
    const at = imports.length > 0 ? imports[imports.length - 1].getEnd() : 0;
    edits.push({ start: at, end: at, text: `\nimport { t } from "${spec}";` });
  }

  edits.sort((a, b) => b.start - a.start);
  let next = source;
  for (const edit of edits) next = next.slice(0, edit.start) + edit.text + next.slice(edit.end);
  touched.push({ file, count: edits.length });
  if (!dry) writeFileSync(file, next);
}

for (const { file, count } of touched) console.log(`${file}: ${count}`);
console.log(`files: ${touched.length}`);
