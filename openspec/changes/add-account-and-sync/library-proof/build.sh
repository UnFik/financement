#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
repository=$(git -C "$here" rev-parse --show-toplevel)
copy=${1:?Give the path of a new folder}
page=${2:-$here/proof.tsx}

mkdir "$copy"
git -C "$repository" archive HEAD:mobile | tar -x -C "$copy"
cp "$page" "$copy/proof.tsx"
cp "$here/vectors.json" "$here/../examples/format-1.json" "$copy/"
cd "$copy"
node -e "
const fs = require('fs');
const edit = (file, change) => {
  const value = JSON.parse(fs.readFileSync(file, 'utf8'));
  change(value);
  fs.writeFileSync(file, JSON.stringify(value, null, 2));
};
edit('package.json', (value) => { value.main = 'proof.tsx'; });
edit('app.json', ({ expo }) => {
  expo.name = 'Crypto proof';
  expo.scheme = 'financementproof';
  expo.android.package = 'com.unfik.financement.proof';
});"
npm ci --no-audit --no-fund
export NODE_ENV=production FINANCEMENT_TEST_BUILD=1
npx expo prebuild --platform android --no-install
cd android
./gradlew :app:assembleRelease --no-daemon -PreactNativeArchitectures="${ABI:-x86_64}" \
  -I "$repository/mobile/scripts/limit-native-jobs.gradle"
echo "APK: $copy/android/app/build/outputs/apk/release/app-release.apk"
