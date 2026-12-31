import type { BuildPlace } from '../config/gunesis/build-place.ts';
import { CppCompiler } from '../config/gunesis/cpp-compiler.ts';
import { FileTree } from '../config/gunesis/file-tree.ts';
import type { ProjectApp } from '../config/gunesis/project-app.ts';
import { ShardFiles } from './shard-files.ts';

/**
 * Builds a server program from its C++ code and the shared code of `gunesis-core`, tests it, and gives the code to the
 * other apps as files. The code is in the app's folder and never in this repo: `shard/` is given, `tests/` is not.
 */
export class ShardApp implements ProjectApp {
  readonly uses = ['gunesis-core'];
  readonly gives = ['shard/'];
  readonly #tree = new FileTree();
  readonly #files = new ShardFiles(this.#tree);
  readonly #compiler = new CppCompiler(this.#tree);
  /** All are part of Windows. */
  readonly #libraries = ['ws2_32', 'secur32', 'crypt32', 'ncrypt', 'bcrypt', 'winmm'];

  async build(place: BuildPlace): Promise<void> {
    const core = place.release('gunesis-core'), { code, main, tests } = await this.#files.find(place.files), shared = await this.#files.code(core, 'core');
    await this.#files.give(place.files, [...code, main], place.candidate);
    const both = [...shared, ...code].filter((path) => path.endsWith('.cpp'));
    await this.#compiler.build(place, [
      { name: 'shard.exe', sources: [...both, main], libraries: this.#libraries },
      { name: 'tests.exe', sources: [...both, ...tests.filter((path) => path.endsWith('.cpp'))], libraries: this.#libraries },
    ], [place.files, core]);
  }
}
