# Proof of the locked data on the emulator

Result on 29 December 2026: 209 of 209 cases of `examples/format-1.json` passed, and 6 of 6 checks of the build passed. The proof used the emulator only. No case ran on a phone.

## Versions

| Part | Version |
|---|---|
| App code | Commit `984bf00` |
| Android | 8.0.0, API 26, emulator, `x86_64` |
| Build | Release, with Hermes (bytecode 99), not a development build |
| Expo SDK and React Native | 58 and 0.88.2 |
| `expo-crypto` | 58.0.9 |
| `@noble/curves` and `@noble/hashes` | 2.5.2 and 2.5.1 |

## Results of the examples

The page runs the same list of cases as the Jest test: `mobile/src/data/crypto/formatCases.ts`. Each case compares the bytes or the code with the example.

| Group | Passed |
|---|---|
| Labels, data keys, items and public keys | 26 of 26 |
| Recovery codes: correct and refused | 9 of 9 |
| Key boxes and the old key box: correct and refused | 14 of 14 |
| QR, approval and session: correct and refused | 7 of 7 |
| Changes: hash and header, and the lock with the same nonce | 47 of 47 |
| Sends: signature | 8 of 8 |
| Phone list: 5 correct entries and 43 refused entries | 48 of 48 |
| Received changes | 50 of 50 |

## Results of the build

| Check | Result |
|---|---|
| The engine is Hermes and the build is a release | Correct |
| `hashBox` calls the native `digest` one time | Correct. The page counted the calls of the native module. |
| `hashBox` with a part of a larger buffer and with an empty box | Correct hashes |
| `randomBytes` calls the native `getRandomValues` | Correct |
| `Math.random` during all cases | 0 calls |

## Not proved

- The results and the times on a phone with `arm64-v8a`.
- The same code on iPhone.
- A note and the repair after a restore of the server. They have no examples in `format-1.json`.

## Do the test again

1. `../library-proof/build.sh <new folder> "$PWD/proof.tsx"` makes a separate copy of the last commit with this page as its entry file. The product does not get the test page.
2. Install the APK and open "Crypto proof". The run takes about 4 minutes on the emulator.
3. `adb logcat -d -s ReactNativeJS` shows one line for each case. The last line has the number of failures.
4. `adb uninstall com.unfik.financement.proof` removes the page.
