import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { setTimeout as wait } from 'node:timers/promises';
import { FileTree } from '../config/gunesis/file-tree.ts';
import { JsonFile } from '../config/gunesis/json-file.ts';
import { PackageFolders } from '../config/gunesis/package-folders.ts';
import { ProgramStarter } from '../config/gunesis/program-starter.ts';
import { startTestRoot } from '../node_modules/.pnpm-config/@gunesis-game/pnpm-plugin-gunesis-infra/pnpmfile.mjs';
import { ShardApp } from '../src/shard-app.ts';

/** Made-up code. The real one is never in this repo. */
const shared = { 'core/adding.h': '#pragma once\nint added(int one, int other);\n', 'core/adding.cpp': '#include "core/adding.h"\nint added(int one, int other) { return one + other; }\n' };
const own = {
  'shard/twice.h': '#pragma once\nint twice(int number);\n',
  'shard/twice.cpp': '#include "core/adding.h"\n#include "shard/twice.h"\nint twice(int number) { return added(number, number); }\n',
  'shard/main.cpp': '#include "shard/twice.h"\n#include <cstdio>\nint main() { std::printf("twice %d\\n", twice(4)); }\n',
  'tests/main.cpp': '#include "shard/twice.h"\n#include <cstdio>\nint main() { std::printf("tested %d\\n", twice(5)); }\n',
};

async function folder(t: TestContext): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'app-'));
  t.after(() => rm(dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 200 }));
  return dir;
}

async function write(dir: string, files: Record<string, string>): Promise<void> {
  for (const [name, text] of Object.entries(files)) {
    await mkdir(dirname(join(dir, name)), { recursive: true });
    await writeFile(join(dir, name), text);
  }
}

test('it waits for the shared code', async (t) => {
  const dataDir = await folder(t);
  await write(join(dataDir, '@gunesis-game/gunesis-shard/Work/files'), own);
  const root = await startTestRoot({ projects: [join(import.meta.dirname, '..')], port: 0, identity: { user: 'u', email: 'u@example.test' }, dataDir, clear: false, freshInstances: false });
  t.after(() => root.close());
  for (const end = Date.now() + 30_000; ; await wait(200)) {
    const page = await (await fetch(root.origin)).text();
    if (/Waiting for gunesis-core/.test(page)) return;
    assert.ok(Date.now() < end, `the page never said what it waits for:\n${page}`);
  }
});

test('the server and its tests are built with the shared code, and only the server\'s code is given', async (t) => {
  const dir = await folder(t), tree = new FileTree(), programs = new ProgramStarter(), stop = new AbortController();
  const packages = new PackageFolders(join(import.meta.dirname, '../package.json'), join(dir, 'packages'), tree, new JsonFile(join(dir, 'packages.json'), {}));
  const files = join(dir, 'files'), core = join(dir, 'core'), candidate = join(dir, 'candidate'), app = new ShardApp();
  const run = (program: string, options: readonly string[] = [], settings = {}) => programs.runWell(program, options, settings, stop.signal);
  const build = () => app.build({
    files, candidate, workspace: join(dir, 'workspace'), signal: stop.signal, run,
    joined: (name) => packages.joined(name),
    package: (name) => assert.fail(name),
    release: (name) => name === 'gunesis-core' ? core : assert.fail(name),
    log: () => {},
  });
  await mkdir(candidate, { recursive: true });
  await write(core, shared);

  await assert.rejects(build, /belongs in the folder "shard"/);
  await write(files, { 'shard/twice.h': own['shard/twice.h'], 'shard/twice.cpp': own['shard/twice.cpp'] });
  await assert.rejects(build, /shard\/main\.cpp is missing/);
  await write(files, { 'shard/main.cpp': own['shard/main.cpp'] });
  await assert.rejects(build, /there are no tests/);
  await write(files, { 'tests/main.cpp': own['tests/main.cpp'] });
  await build();
  assert.deepEqual((await readdir(candidate, { recursive: true })).sort(), ['shard', 'shard.exe', join('shard', 'main.cpp'), join('shard', 'twice.cpp'), join('shard', 'twice.h'), 'tests.exe'].sort());
  assert.match((await run(join(candidate, 'shard.exe'))).output, /twice 8/);
  assert.match((await run(join(candidate, 'tests.exe'))).output, /tested 10/);
});
