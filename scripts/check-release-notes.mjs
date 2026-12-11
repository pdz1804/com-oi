// Every version needs release notes written for the people who play: docs/releases/v<version>.md
import { existsSync, readFileSync } from 'node:fs';

const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const file = `docs/releases/v${version}.md`;
const problems = [];
if (!existsSync(file)) problems.push(`${file} is missing. Copy the shape from docs/releases/README.md.`);
else {
  const text = readFileSync(file, 'utf8');
  if (!text.startsWith(`# Cơm Ơi! v${version}\n`)) problems.push(`${file} must start with "# Cơm Ơi! v${version}".`);
  if (!/^## .+\n+- /m.test(text)) problems.push(`${file} needs at least one "##" heading with a "- " list.`);
  if (/TODO|TBD/.test(text)) problems.push(`${file} still has a TODO or TBD.`);
}
for (const problem of problems) console.error(problem);
if (problems.length) process.exit(1);
console.log(`Release notes for v${version} are in place.`);
