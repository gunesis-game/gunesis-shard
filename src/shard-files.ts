import { copyFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { FileTree } from '../config/gunesis/file-tree.ts';

/** Knows which of the app's files are the server's code and which are its tests. */
export class ShardFiles {
  readonly #tree: FileTree;
  readonly #kinds = /\.(?:h|cpp)$/;
  /** Only this one is not in the tests, which have a beginning of their own. */
  readonly #main = 'shard/main.cpp';

  constructor(tree: FileTree) {
    this.#tree = tree;
  }

  /** The paths in `files`, with forward slashes. */
  async find(files: string): Promise<{ code: string[]; main: string; tests: string[] }> {
    const [code, tests] = [await this.code(files, 'shard'), await this.code(files, 'tests')];
    if (code.length === 0) throw new Error('there is no C++ code yet: it belongs in the folder "shard" of the app\'s files, and its tests in "tests"');
    if (!code.includes(this.#main)) throw new Error(`${this.#main} is missing: the program begins there`);
    if (!tests.some((path) => path.endsWith('.cpp'))) throw new Error('there are no tests: they belong in the folder "tests" of the app\'s files');
    return { code: code.filter((path) => path !== this.#main), main: this.#main, tests };
  }

  async code(files: string, folder: string): Promise<string[]> {
    return (await this.#tree.list(join(files, folder))).filter((path) => this.#kinds.test(path)).map((path) => `${folder}/${path}`);
  }

  async give(files: string, code: readonly string[], target: string): Promise<void> {
    for (const path of code) {
      await mkdir(dirname(join(target, path)), { recursive: true });
      await copyFile(join(files, path), join(target, path));
    }
  }
}
