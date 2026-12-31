# gunesis-shard

An app for [cf-infra](https://github.com/gunesis-game/gunesis-infra-app), set up by `gunesis-infra-app`. It is for C++ code of a server program, which it builds with the shared code of [gunesis-core](https://github.com/gunesis-game/gunesis-core), tests, and gives to the other apps.

**The C++ code is not in this repo.** It is in the app's folder on each developer's PC. The app's page shows where that is.

So far the app only runs. It does not build anything yet.

## Work on the app

```sh
pnpm install
pnpm run test
pnpm run try --data <a folder outside of any repo>
```

`try` runs the app without the launcher, and keeps its files in the given folder.
