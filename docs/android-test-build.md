# Android test build on a Windows laptop

This procedure makes an installable Android app (APK) without a cloud build. It does not upload a file. It does not need an Expo account, administrator rights or Android Studio.

The APK is a release variant for `arm64-v8a`. It contains the JavaScript bundle, thus it does not need Metro. It opens the encrypted database of SQLCipher. The debug key of the Expo template signs it. Do not send this APK to a store.

## Versions

| Tool | Version | Source of the version |
|---|---|---|
| JDK | Microsoft OpenJDK 17.0.21.1 | The Expo documents and `jvmToolchain(17)` of the React Native Gradle plugin |
| Android command line tools | 17093898 | The Google repository list |
| Android platform | `platforms;android-37.0` | `compileSdk` 37 in the React Native version catalog |
| Android build-tools | 37.0.0 | The React Native version catalog |
| Android build-tools | 36.0.0 | The default of the Android Gradle plugin. `@react-native-community/datetimepicker` does not set a version, thus it uses this one |
| Android NDK | 27.1.12297006 | The React Native version catalog |
| CMake | 3.22.1 | The default of the Android Gradle plugin, because no module sets a version |
| Gradle | 9.4.1 | The Gradle wrapper of the Expo template |
| Android Gradle plugin | 9.2.1 | The React Native version catalog |
| Kotlin | 2.2.0 | The React Native version catalog |

The minimum Android version is API 24. The target version is API 36.

After an upgrade of Expo or React Native, compare these versions with `mobile/node_modules/react-native/gradle/libs.versions.toml`.

## Space and memory

| Folder | Size |
|---|---|
| `%LOCALAPPDATA%\Android\Sdk` | 2.9 GB |
| `C:\pf-build\gradle-home` | 3.0 GB |
| `C:\pf-build\app` | 4.6 GB |
| `C:\pf-build\tools` and `C:\pf-build\android-home` | 0.6 GB |

Each script examines the free space before a large step and stops when less than 6 GB is free. The scripts do not examine the space during a step. When the memory is full, Windows makes its page file larger. In the build of 28 December 2026 the page file became 16.8 GB, and the free space went from 16 GB to 8 GB. Close large programs before you build.

The build uses a maximum of 3 GB for the Gradle heap, two workers and three C++ compile jobs. The Gradle daemon stops at the end of the build. A build from an empty `app` folder, with the Gradle packages already downloaded, took 28 minutes on 28 December 2026. The first build also downloads the Gradle packages.

To get the space back, delete `C:\pf-build\app` and `C:\pf-build\gradle-home`. The next build makes them again.

## Install the tools

Do this one time. Run the command in `mobile`:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\install-android-tools.ps1
```

The script makes sure that the hash of each downloaded archive is correct. It puts the JDK in `C:\pf-build\tools` and the Android packages in `%LOCALAPPDATA%\Android\Sdk`. It accepts the Android SDK licence for the packages in the table only. It does not change `PATH`, `JAVA_HOME` or `ANDROID_HOME` of the user. The package manager also updates `platform-tools` to the newest version.

The Android command line tools send usage data to Google by default. The script uses `--no-metrics`, thus it sends no usage data. Do not use `sdkmanager.bat`, because it does not have this option.

## Build the APK

```powershell
powershell -ExecutionPolicy Bypass -File scripts\build-android-test.ps1
```

The script does these steps:

1. It exports the last commit of `main` to `C:\pf-build\app`. Changes without a commit are not in the APK.
2. It installs the packages of the lock file.
3. It makes the Android project with `expo prebuild` in the export. The repository does not change.
4. It builds the release variant.
5. It writes the APK to `C:\pf-build\output` and shows its size and its SHA-256.

To build again after a change of only the source code, add `-KeepPackages`. The script stops if the packages, the app config, the plugins or the assets are different.

## The local server

The script sets `FINANCEMENT_TEST_BUILD=1`. With this value, `mobile/plugins/withLocalServerHttp.js` permits HTTP to `127.0.0.1` and refuses HTTP to all other addresses. Without this value, a release build refuses all HTTP on all Android versions. A development build permits HTTP, because it loads the code from Metro. Do not set this value for a build that users get.

To use a server on the computer, connect the phone and run `adb reverse tcp:<port> tcp:<port>`. Then the address `http://127.0.0.1:<port>` in the app goes to the computer.

## Long paths on Windows

The Ninja tool in CMake 3.22.1 cannot use a path of more than 260 characters. Expo sets a limit of 1024 characters for the object files, thus the C++ build of the app stops on Windows. The script sets `expo.android.cmakeObjectPathMax=0`, thus CMake uses its limit of 250 characters and makes long names shorter. The script also uses the short path `C:\pf-build`. The configuration of the app does not change.

## Examine the APK

Use the tools in `%LOCALAPPDATA%\Android\Sdk\build-tools\37.0.0`:

```powershell
$env:JAVA_HOME = 'C:\pf-build\tools\jdk-17'
aapt2.exe dump badging <apk>
apksigner.bat verify --verbose --print-certs <apk>
zipalign.exe -c -P 16 4 <apk>
```

Make sure that:

- the package is `com.unfik.financement` and `native-code` is only `arm64-v8a`
- the output does not contain `application-debuggable`
- `aapt2.exe dump xmltree --file res/xml/network_security_config.xml <apk>` shows only the domain `127.0.0.1`. If the file has a short name in the APK, find it with `aapt2.exe dump resources <apk>`
- the APK contains `assets/index.android.bundle`, `lib/arm64-v8a/libexpo-sqlite.so` and `lib/arm64-v8a/libcrypto.so`
- `libexpo-sqlite.so` contains the texts `cipher_version` and `sqlcipher_export`
- `aapt2.exe dump permissions <apk>` shows only `android.permission.INTERNET` and the receiver permission of the app itself. `blockedPermissions` in `mobile/app.json` removes the permissions that the Expo template and the libraries add. When a later stage needs one of them, remove it from that list

These checks show that SQLCipher is in the APK. They do not show that the database on a phone is encrypted.

## Limits

- An app from EAS Build has the same package name and a different key. Remove it from the phone before you install this APK. This also deletes its data.
- `TestNotice` does not show in this APK. It shows only when the database is not encrypted, and a release variant opens only an encrypted database.
- The APK is not debuggable. Thus `adb run-as` cannot read its database.
