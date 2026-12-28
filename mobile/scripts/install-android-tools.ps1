param(
  [string]$Root = 'C:\pf-build',
  [string]$Sdk = "$env:LOCALAPPDATA\Android\Sdk",
  [int]$Parts = 6,
  [int]$MinimumFreeGb = 6
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

$jdk = @{
  Url    = 'https://aka.ms/download-jdk/microsoft-jdk-17.0.21.1-1-windows-x64.zip'
  File   = 'jdk17.zip'
  Method = 'SHA256'
  Hash   = '364901796b376c427b4a0ff1caebc7ed37c0b055d6a1846b2e2258fc3b166683'
}
$commandLine = @{
  Url    = 'https://dl.google.com/android/repository/commandlinetools-win-17093898_latest.zip'
  File   = 'cmdline.zip'
  Method = 'SHA1'
  Hash   = '967ec3b35648fec8bb5720e2745b04073767a1ce'
}
$ndk = @{
  Url    = 'https://dl.google.com/android/repository/android-ndk-r27b-windows.zip'
  File   = 'ndk.zip'
  Method = 'SHA1'
  Hash   = '3bb7efc850cd0af7707854b7e0d5c3b6a7153703'
}
$ndkVersion = '27.1.12297006'
$packages = @(
  'platforms/android-37.0',
  'build-tools/37.0.0',
  'build-tools/36.0.0',
  'cmake/3.22.1'
)

function Assert-FreeSpace {
  $free = [math]::Round((Get-PSDrive -Name $Root.Substring(0, 1)).Free / 1GB, 1)
  Write-Output "Free space: $free GB"
  if ($free -lt $MinimumFreeGb) { throw "Less than $MinimumFreeGb GB is free." }
}

function Save-Parts($Url, $Path) {
  $curl = "$env:SystemRoot\System32\curl.exe"
  $head = & $curl -sIL $Url
  $size = [long](($head | Select-String '^content-length: *(\d+)' | Select-Object -Last 1).Matches[0].Groups[1].Value)
  $step = [math]::Ceiling($size / $Parts)
  $jobs = foreach ($index in 0..($Parts - 1)) {
    $first = $index * $step
    $last = [math]::Min($first + $step, $size) - 1
    $job = Start-Process $curl -PassThru -NoNewWindow -ArgumentList "-sSfL --retry 5 --retry-all-errors -r $first-$last -o `"$Path.$index`" $Url"
    $null = $job.Handle
    $job
  }
  $jobs | Wait-Process
  if ($jobs | Where-Object { $_.ExitCode -ne 0 }) { throw "Cannot download $Url" }
  $target = [IO.File]::Create($Path)
  foreach ($index in 0..($Parts - 1)) {
    $part = [IO.File]::OpenRead("$Path.$index")
    $part.CopyTo($target)
    $part.Dispose()
    Remove-Item "$Path.$index"
  }
  $target.Dispose()
}

function Get-Archive($Source) {
  $path = Join-Path "$Root\downloads" $Source.File
  if (-not (Test-Path $path)) { Save-Parts $Source.Url $path }
  $actual = (Get-FileHash -Algorithm $Source.Method -Path $path).Hash
  if ($actual -ne $Source.Hash) { throw "The hash of $($Source.File) is not correct: $actual" }
  Write-Host "Correct hash: $($Source.File)"
  $path
}

function Expand-Single($Archive, $Target) {
  $temporary = "$Root\downloads\expanded"
  New-Item -ItemType Directory -Force $temporary | Out-Null
  & "$env:SystemRoot\System32\tar.exe" -xf $Archive -C $temporary
  if ($LASTEXITCODE -ne 0) { throw "Cannot open $Archive" }
  New-Item -ItemType Directory -Force (Split-Path $Target) | Out-Null
  Move-Item (Get-ChildItem $temporary | Select-Object -First 1).FullName $Target
  Remove-Item $temporary
}

New-Item -ItemType Directory -Force "$Root\downloads", "$Root\tools" | Out-Null
Assert-FreeSpace
if (-not (Test-Path "$Root\tools\jdk-17")) { Expand-Single (Get-Archive $jdk) "$Root\tools\jdk-17" }
if (-not (Test-Path "$Sdk\cmdline-tools\latest")) {
  Expand-Single (Get-Archive $commandLine) "$Sdk\cmdline-tools\latest"
}
if (-not (Test-Path "$Sdk\ndk\$ndkVersion")) {
  Assert-FreeSpace
  Expand-Single (Get-Archive $ndk) "$Sdk\ndk\$ndkVersion"
  Assert-FreeSpace
}

$env:JAVA_HOME = "$Root\tools\jdk-17"
$env:ANDROID_HOME = $Sdk
$env:ANDROID_USER_HOME = "$Root\android-home"
$manager = "`"$Sdk\cmdline-tools\latest\bin\android.exe`" --no-metrics --sdk=`"$Sdk`" sdk"
foreach ($package in $packages) {
  Assert-FreeSpace
  Write-Output "Package: $package"
  cmd /c "echo y| $manager install $package 2>&1" | Select-Object -Last 2
  if ($LASTEXITCODE -ne 0) { throw "Cannot install $package" }
}
cmd /c "$manager list 2>&1"
Assert-FreeSpace
