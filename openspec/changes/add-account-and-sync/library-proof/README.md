# Proof of the encryption libraries on the emulator

Result on 29 December 2026: 49 of 49 cases passed. The libraries can make and open the format of the locked data. The proof used the emulator only. No case ran on a phone.

## Versions

| Part | Version |
|---|---|
| Android | 8.0.0, API 26, emulator, `x86_64` |
| Build | Release, with Hermes (bytecode 99), not a development build |
| Expo SDK and React Native | 58 and 0.88.2 |
| `expo-crypto` | 58.0.9 |
| `@noble/curves` and `@noble/hashes` | 2.5.2 and 2.5.1 |

## Results of `expo-crypto`

| Case | Result |
|---|---|
| Lock and open AES-256-GCM test case 16, which has additional data | Correct bytes |
| Open a box from Node.js. The same content, key and nonce give the bytes of Node.js | Correct |
| Open a box of the app in Node.js | Correct. Different additional data is refused |
| One changed byte of the nonce, of the content, of the tag and of the additional data | Each refused |
| No additional data, empty additional data, a different key, a box that is one byte shorter | Each refused |
| A box of 27 bytes and a key of 31 bytes | Each refused |
| `Uint8Array` values that are a part of a larger buffer | Correct bytes |
| Content of 0, 1, 4,096, 65,536 and 262,144 bytes | Correct |
| 2,000 locks, 50 at a time | 2,000 different nonces |
| `digest()` and `@noble/hashes` give the same SHA-256 | Correct |

## Results of `@noble/curves` and `@noble/hashes`

| Case | Result |
|---|---|
| Ed25519: the five examples of RFC 8032, section 7.1 | Correct |
| Ed25519: a changed message, a changed signature and a different key | Each refused |
| X25519: the two examples of RFC 7748, section 5.2, and the example of section 6.1 | Correct |
| X25519: a public key of zeros | Refused |
| HKDF-SHA256: the three examples of RFC 5869 for SHA-256 | Correct |
| SHA-256: empty, `abc`, 448 bits and one million `a` | Correct |

## Random values

- Hermes has no `globalThis.crypto`. Without a seed, `@noble/curves` makes no key and gives the error `crypto.getRandomValues must be defined`. It does not use a weak source.
- A key gets its seed from `expo-crypto`: `x25519.keygen(getRandomValues(new Uint8Array(32)))`.
- The test counted the calls of `Math.random` during all cases. There were none.
- Do not use `getRandomBytes` for a key. In a development build it can use `Math.random`. `getRandomValues` and `getRandomBytesAsync` do not have this path.

## Rules for the code

- A wrong tag gives the code `ERR_UNSPECIFIED_ANDROID_EXCEPTION`. A box that is too short and a wrong key length give the same code. Thus the code does not tell the cause. Treat each error of the open step as a damaged box, and check the lengths before that step.
- The error text has the names of the functions but no content and no key.

## HTTP in the test build

The same build had the network rule of task 1.2. With `adb reverse`, `http://127.0.0.1:18080` gave the status 200. `http://10.0.2.2:18080` and `http://localhost:18080` were refused with `not permitted by network security policy`.

## Times

The emulator has no hardware support and other work used the computer. These times are not a measure for a phone.

| Work | Median |
|---|---|
| Sign 500 bytes | 203 ms |
| Check a signature | 563 ms |
| X25519 shared secret | 492 ms |
| Lock 2 KiB | 27 ms |
| Open 2 KiB | 20 ms |

## Not proved

- The times and all results on a phone with `arm64-v8a`.
- The default refusal of HTTP. Android 8 permits HTTP without a rule. Android 9 and later refuse it.
- The behaviour of the same code on iPhone.
- The version 2.5.2 of `@noble/curves` is newer than its last audit, which was for 2.3.0.

## Do the test again

1. `./build.sh <new folder>` makes a separate copy of the last commit with `proof.tsx` as its entry file. The product does not get the test page. The APK of this report came from the same steps before the commit.
2. Start a server on `127.0.0.1:18080` that answers with status 200, and run `adb reverse tcp:18080 tcp:18080`.
3. Install the APK and open "Crypto proof".
4. `adb logcat -d -s ReactNativeJS > run.txt` shows one line for each case. The last line has the number of failures.
5. `node open-box.mjs vectors.json run.txt` opens the box of the app in Node.js.

`node make-vectors.mjs vectors.json <folder>` makes the examples again. The folder must have `rfc5869.txt`, `rfc7748.txt` and `rfc8032.txt` from the RFC Editor.
