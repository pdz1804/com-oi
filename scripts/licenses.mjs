// Collects the licence texts of every library and font that ships with the game into public/third-party-licenses.txt
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { dependencies } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const parts = Object.keys(dependencies)
  .sort()
  .map((name) => {
    const folder = join(root, 'node_modules', name);
    const { version, license } = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8'));
    const file = ['LICENSE', 'LICENSE.md', 'LICENSE.txt'].map((f) => join(folder, f)).find(existsSync);
    if (!file) throw new Error(`${name} has no licence file`);
    return `${name} ${version} (${license})\n${'='.repeat(72)}\n\n${readFileSync(file, 'utf8').trim()}\n`;
  });
writeFileSync(join(root, 'public/third-party-licenses.txt'), parts.join('\n\n'));
console.log(`${parts.length} licences written`);
