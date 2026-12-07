import { copyFile, mkdir, rm, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { deploymentIdentity } from './deployment-identity.mjs';

const root = resolve(import.meta.dirname, '..');
const config = JSON.parse(await readFile(resolve(root, 'aleph.config.json'), 'utf8'));
const output = resolve(root, 'public', 'data.json');

await mkdir(resolve(root, 'public'), { recursive: true });

if (config.step === 1) {
  await copyFile(resolve(root, 'data.json'), output);
} else {
  await rm(output, { force: true });
}

if (!process.argv.includes('--local')) {
  const identity = deploymentIdentity(process.env, config);
  await writeFile(resolve(root, 'public', 'aleph.json'),
    JSON.stringify(identity, null, 2) + '\n', 'utf8');
}
