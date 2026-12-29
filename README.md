# Financement

An app for Android and iPhone that records money in and money out. The data stays on the phone first. A server for sync comes in stage 2.

| Folder | Contents |
|---|---|
| `mobile` | The app: Expo, React Native and TypeScript |
| `openspec` | The specs of the behaviour, and the changes that are in work |
| `docs` | The location of the product documents, and the architecture |
| `server` | The sync server. Stage 2 adds this folder |

## Get the product documents and the design

The product documents, the design files and the Android test app are in the branch `shared-files`. This branch has no common history with `main`.

```sh
git worktree add ../financement-shared shared-files
```

The folder `personal-finance` in that branch is a copy of the shared folder that `docs/README.md` gives.

## Start the app

```sh
cd mobile
npm install
npm start
```

Open the app with Expo Go on a phone in the same Wi-Fi network. Use sample data only, because Expo Go does not encrypt the database.

## Check the app

```sh
cd mobile
npm run check
```

The tests of the sync start the real server of `server` on 127.0.0.1. Thus the check needs Go 1.27.5 in `PATH`, the version in `server/go.mod`. Without it, these tests fail with a clear message. The tests do not get a different Go from the internet.

Read `AGENTS.md` before you change a file.
