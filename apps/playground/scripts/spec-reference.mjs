#!/usr/bin/env node
/**
 * Generates src/generated/spec-reference.json from the TSDoc in
 * packages/core/src/types.ts, so the Spec reference page cannot drift from the
 * types. `--check` exits 1 when the committed file is out of date (CI).
 */
import ts from 'typescript';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('../../../packages/core/src/types.ts', import.meta.url));
const target = fileURLToPath(new URL('../src/generated/spec-reference.json', import.meta.url));

const file = ts.createSourceFile(source, readFileSync(source, 'utf8'), ts.ScriptTarget.Latest, true);
const doc = (node) =>
  ts
    .getJSDocCommentsAndTags(node)
    .filter(ts.isJSDoc)
    .slice(-1)
    .map((d) => ts.getTextOfJSDocComment(d.comment) ?? '')
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

const entries = [];
file.forEachChild((node) => {
  if (ts.isInterfaceDeclaration(node)) {
    entries.push({
      name: node.name.text,
      kind: 'interface',
      doc: doc(node),
      fields: node.members.filter(ts.isPropertySignature).map((m) => ({
        name: m.name.getText(file),
        type: m.type?.getText(file).replace(/\s+/g, ' ') ?? 'unknown',
        optional: Boolean(m.questionToken),
        doc: doc(m),
      })),
    });
  } else if (ts.isTypeAliasDeclaration(node)) {
    entries.push({ name: node.name.text, kind: 'type', doc: doc(node), type: node.type.getText(file).replace(/\s+/g, ' ') });
  }
});

const header = file.getFullText().match(/^\/\*\*([\s\S]*?)\*\//)?.[1].replace(/^\s*\* ?/gm, '').replace(/\s+/g, ' ').trim() ?? '';
const json = `${JSON.stringify({ header, entries }, null, 2)}\n`;

if (process.argv.includes('--check')) {
  const current = readFileSync(target, 'utf8');
  if (current !== json) {
    console.error('src/generated/spec-reference.json is out of date: run pnpm --filter playground reference');
    process.exit(1);
  }
  console.log('spec reference is up to date');
} else {
  writeFileSync(target, json);
  console.log(`wrote ${entries.length} types to src/generated/spec-reference.json`);
}
