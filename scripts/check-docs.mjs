/** Documents that nobody checks end up lying: every story needs a real test and every link a real file. */
import { existsSync, globSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const read = (path) => readFileSync(path, 'utf8');
const problems = [];

const tests = globSync(['e2e/**/*.spec.ts', 'src/**/*.spec.ts']).map(read).join('\n');
for (const story of read('docs/product/user-stories.md')
  .split(/^## (?=\d)/m)
  .slice(1)) {
  const title = story.split('\n', 1)[0];
  const proofs = [...story.matchAll(/^- Proof: `(.+)`$/gm)].map(([, name]) => name);
  if (proofs.length === 0) problems.push(`Story without a proof: ${title}`);
  for (const proof of proofs) {
    if (!tests.includes(proof))
      problems.push(`"${title}" names a test that does not exist: ${proof}`);
  }
}

for (const path of globSync(['*.md', 'docs/**/*.md'])) {
  for (const [, link] of read(path).matchAll(/\]\((?!https?:|mailto:|#)([^)#]+)/g)) {
    if (!existsSync(resolve(dirname(path), link))) problems.push(`Broken link in ${path}: ${link}`);
  }
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('Documents checked.');
