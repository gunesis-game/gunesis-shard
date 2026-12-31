# gunesis-shard

An app for [cf-infra](https://github.com/gunesis-game/gunesis-infra-app), set up by `gunesis-infra-app`. It builds a server program from C++ code and the shared code of [gunesis-core](https://github.com/gunesis-game/gunesis-core), tests it, and gives the tested code to the other apps, which compile it into programs of their own.

**The C++ code is not in this repo.** It is in the app's folder on each developer's PC. The app's page shows where that is.

| In the app's folder `files` | What it is |
|---|---|
| `shard/` | The server's code, `.h` and `.cpp`. The other apps get it. |
| `shard/main.cpp` | Where the usual program begins. Another app that builds one with more in it has a file like this of its own. |
| `tests/` | Its tests, which become one program, `tests.exe`. The others do not get them. |
| `tests/tests.json` | Which tests there are, as described in the README of `gunesis-infra-app` |

Files include each other from there, such as `#include "shard/example.h"`, and the shared code with `#include "core/example.h"`.

## What happens after a change

It starts with a change in the app's folder, or with a new release of `gunesis-core`.

1. Everything that changed is compiled, as C++17 without exceptions, with warnings as mistakes. The compiler comes as packages. The result is `shard.exe` and `tests.exe`, next to each other, so that the tests can start the server.
2. The tests run.
3. If all passed, this is the new release.

## Work on the app

```sh
pnpm install
pnpm run test
pnpm run try --data <a folder outside of any repo>
```

The tests use made-up code and the real compiler. `try` runs the app without the launcher, and keeps its files in the given folder.

- `src/shard-app.ts` says what is different about this app.
- `src/shard-files.ts` knows which files are the server and which are its tests.
- The compiling itself is in `config/gunesis/cpp-compiler.ts`, which comes from `gunesis-infra-app` and is the same in all apps. A newer version replaces it, and never changes the files above.
- `src/programs.ts` lists every program that may run.
