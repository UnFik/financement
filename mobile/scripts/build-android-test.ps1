param(
  [string]$Repository = (Resolve-Path "$PSScriptRoot\..\.."),
  [string]$Commit = 'main',
  [string]$Root = 'C:\pf-build',
  [string]$Sdk = "$env:LOCALAPPDATA\Android\Sdk",
  [string]$Abi = 'arm64-v8a',
  [int]$Workers = 2,
  [int]$MinimumFreeGb = 6,
  [switch]$KeepPackages
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$app = "$Root\app"
$output = "$Root\output"

$env:JAVA_HOME = "$Root\tools\jdk-17"
$env:ANDROID_HOME = $Sdk
$env:ANDROID_USER_HOME = "$Root\android-home"
$env:GRADLE_USER_HOME = "$Root\gradle-home"
$env:EXPO_NO_TELEMETRY = '1'
$env:CI = '1'
$env:NODE_ENV = 'production'
$env:FINANCEMENT_TEST_BUILD = '1'

function Write-Step($Text) { Write-Output "$(Get-Date -Format 'HH:mm:ss') $Text" }

function Assert-FreeSpace {
  $free = [math]::Round((Get-PSDrive -Name $Root.Substring(0, 1)).Free / 1GB, 1)
  Write-Step "Free space: $free GB"
  if ($free -lt $MinimumFreeGb) { throw "Less than $MinimumFreeGb GB is free." }
}

function Invoke-Native($Command) {
  cmd /c "$Command 2>&1"
  if ($LASTEXITCODE -ne 0) { throw "Exit code ${LASTEXITCODE}: $Command" }
}

New-Item -ItemType Directory -Force $output, $env:GRADLE_USER_HOME | Out-Null
Set-Content -Encoding ascii "$env:GRADLE_USER_HOME\gradle.properties" @(
  'org.gradle.jvmargs=-Xmx3072m -XX:MaxMetaspaceSize=1024m -Dfile.encoding=UTF-8',
  "org.gradle.workers.max=$Workers",
  'org.gradle.daemon=false',
  'org.gradle.priority=low',
  'kotlin.compiler.execution.strategy=in-process',
  'android.builder.sdkDownload=false'
)
Assert-FreeSpace

$git = "git -C `"$Repository`""
$hash = (Invoke-Native "$git rev-parse $Commit").Trim()
Write-Step "Export commit $hash"
if ($KeepPackages) {
  $previous = (Get-Content "$Root\source-commit.txt").Trim()
  Invoke-Native "$git diff --exit-code --stat $previous $hash -- mobile/package.json mobile/package-lock.json mobile/app.json mobile/plugins mobile/assets"
  Remove-Item -Recurse -Force "$app\src"
} else {
  if (Test-Path $app) { throw "$app is already there. Delete it, or use -KeepPackages." }
  New-Item -ItemType Directory $app | Out-Null
}
Invoke-Native "$git archive --format=tar -o `"$Root\source.tar`" ${hash}:mobile"
Invoke-Native "`"$env:SystemRoot\System32\tar.exe`" -xf `"$Root\source.tar`" -C `"$app`""
Set-Content -Encoding ascii "$Root\source-commit.txt" $hash

if (-not $KeepPackages) {
  Set-Location $app
  Write-Step 'Install the packages of the lock file'
  $env:NODE_ENV = ''
  Invoke-Native 'npm ci --no-audit --no-fund --loglevel=error'
  $env:NODE_ENV = 'production'
  Write-Step 'Make the Android project'
  Invoke-Native 'npx expo prebuild --platform android --no-install'
}

Assert-FreeSpace
Set-Location "$app\android"
Write-Step 'Build the release variant'
Invoke-Native ".\gradlew.bat :app:assembleRelease --no-daemon --console=plain --max-workers=$Workers -PreactNativeArchitectures=$Abi -Pexpo.android.cmakeObjectPathMax=0 -I `"$PSScriptRoot\limit-native-jobs.gradle`""

$version = (Get-Content -Raw "$app\app.json" | ConvertFrom-Json).expo.version
$apk = "$output\personal-finance-$version-test-$($hash.Substring(0, 7))-$Abi.apk"
Copy-Item -Force "$app\android\app\build\outputs\apk\release\app-release.apk" $apk
Write-Step "APK: $apk"
Write-Step "Size: $((Get-Item $apk).Length) bytes"
Write-Step "SHA-256: $((Get-FileHash -Algorithm SHA256 $apk).Hash.ToLower())"
Assert-FreeSpace
Write-Step 'DONE'
