import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { startTestRoot } from '../node_modules/.pnpm-config/@gunesis-game/pnpm-plugin-gunesis-infra/pnpmfile.mjs';

test('the app runs and shows its page', async (t) => {
  const dataDir = await mkdtemp(join(tmpdir(), 'app-'));
  const root = await startTestRoot({ projects: [join(import.meta.dirname, '..')], port: 0, identity: { user: 'u', email: 'u@example.test' }, dataDir, clear: false, freshInstances: false });
  t.after(async () => {
    await root.close();
    await rm(dataDir, { recursive: true, force: true });
  });
  const response = await fetch(root.origin);
  assert.equal(response.status, 200);
  assert.match(await response.text(), /Ready/);
});
