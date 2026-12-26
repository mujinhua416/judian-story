param(
    [string]$JdkHome = $env:JAVA_HOME,
    [string]$AndroidSdk = $env:ANDROID_HOME,
    [string]$Version = '',
    [string]$PythonExe = $env:JUDIAN_PYTHON
)
# 句点物语 · Android 手动打包脚本（不依赖 Gradle / Capacitor）
# 需要：JDK 17、Android SDK cmdline-tools、platforms;android-35、build-tools;35.0.0；先运行 pnpm build
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

if (-not $Version) { $Version = (Get-Content 'package.json' -Raw -Encoding UTF8 | ConvertFrom-Json).version }
$parts = $Version.Split('.')
$versionCode = [int]$parts[0] * 10000 + [int]$parts[1] * 100 + [int]$parts[2]
$build = Join-Path $root '.build/android-build'
if (Test-Path $build) { Remove-Item -Recurse -Force $build }
New-Item -ItemType Directory -Force $build, 'release', 'android/assets/www' | Out-Null

if (-not $JdkHome) {
    $candidate = Get-ChildItem '.tooling/jdk' -Directory -ErrorAction SilentlyContinue | Where-Object { Test-Path (Join-Path $_.FullName 'bin/java.exe') } | Select-Object -First 1
    if ($candidate) { $JdkHome = $candidate.FullName }
}
if (-not $AndroidSdk) {
    if (Test-Path '.tooling/android-sdk/platforms/android-35/android.jar') { $AndroidSdk = (Resolve-Path '.tooling/android-sdk').Path }
    elseif ($env:ANDROID_SDK_ROOT -and (Test-Path (Join-Path $env:ANDROID_SDK_ROOT 'platforms/android-35/android.jar'))) { $AndroidSdk = $env:ANDROID_SDK_ROOT }
}
if (-not $JdkHome -or -not (Test-Path (Join-Path $JdkHome 'bin/javac.exe'))) { throw 'Need JDK 17. Pass -JdkHome or set JAVA_HOME.' }
if (-not $AndroidSdk -or -not (Test-Path (Join-Path $AndroidSdk 'platforms/android-35/android.jar'))) { throw 'Need Android SDK platform 35. Pass -AndroidSdk or set ANDROID_HOME.' }
$bt = Join-Path $AndroidSdk 'build-tools/35.0.0'
$aapt2 = Join-Path $bt 'aapt2.exe'
$d8 = Join-Path $bt 'd8.bat'
$zipalign = Join-Path $bt 'zipalign.exe'
$apksigner = Join-Path $bt 'apksigner.bat'
$androidJar = Join-Path $AndroidSdk 'platforms/android-35/android.jar'
$lambdaStubs = Join-Path $bt 'core-lambda-stubs.jar'
foreach ($p in @($aapt2,$d8,$zipalign,$apksigner,$androidJar,$lambdaStubs)) { if (-not (Test-Path $p)) { throw "Missing Android build component: $p" } }
if (-not (Test-Path 'dist/index.html')) { throw 'dist/ not found. Run pnpm build first.' }

$env:JAVA_HOME = $JdkHome
$env:Path = (Join-Path $JdkHome 'bin') + ';' + $env:Path
$javac = Join-Path $JdkHome 'bin/javac.exe'
$jar = Join-Path $JdkHome 'bin/jar.exe'
$keytool = Join-Path $JdkHome 'bin/keytool.exe'

Write-Host '1/7 copy web bundle -> android/assets/www'
Get-ChildItem 'android/assets/www' -Force | Remove-Item -Recurse -Force
Copy-Item -Path 'dist/*' -Destination 'android/assets/www' -Recurse -Force

$pyCandidates = @($PythonExe, $env:JUDIAN_PYTHON, (Get-Command python -ErrorAction SilentlyContinue).Source, (Get-Command python3 -ErrorAction SilentlyContinue).Source) | Where-Object { $_ -and (Test-Path $_) }
$PythonExe = ''
foreach ($cand in $pyCandidates) {
    & $cand --version *> $null
    if ($LASTEXITCODE -eq 0) { $PythonExe = $cand; break }
}
if (-not $PythonExe) { throw 'Python 3 is required to normalize Windows aapt2 asset paths. Pass -PythonExe <path>.' }

Write-Host '2/7 aapt2 compile + link'
New-Item -ItemType Directory -Force "$build/gen" | Out-Null
& $aapt2 compile --dir 'android/res' -o "$build/res.zip"
if ($LASTEXITCODE -ne 0) { throw 'aapt2 compile failed' }
& $aapt2 link -o "$build/unsigned-base.apk" -I $androidJar --manifest 'android/AndroidManifest.xml' -R "$build/res.zip" --java "$build/gen" --min-sdk-version 24 --target-sdk-version 34 --version-code $versionCode --version-name $Version --auto-add-overlay -A 'android/assets'
if ($LASTEXITCODE -ne 0) { throw 'aapt2 link failed' }
# aapt2.exe on Windows writes asset names like assets/www\assets\app.js (backslashes),
# which makes Android AssetManager.list('www') empty -> WebView gets 404. Rewrite them.
& $PythonExe 'scripts/fix-apk-asset-paths.py' "$build/unsigned-base.apk"
if ($LASTEXITCODE -ne 0) { throw 'asset path normalization failed' }

Write-Host '3/7 javac'
New-Item -ItemType Directory -Force "$build/classes" | Out-Null
& $javac -encoding UTF-8 -source 8 -target 8 -Xlint:-options -bootclasspath ($androidJar + ';' + $lambdaStubs) -d "$build/classes" "$build/gen/com/judian/story/R.java" 'android/java/com/judian/story/MainActivity.java'
if ($LASTEXITCODE -ne 0) { throw 'javac failed' }

Write-Host '4/7 d8 dex'
& $jar cf "$build/classes.jar" -C "$build/classes" .
if ($LASTEXITCODE -ne 0) { throw 'jar classes failed' }
New-Item -ItemType Directory -Force "$build/dex" | Out-Null
& $d8 --release --lib $androidJar --min-api 24 --output "$build/dex" "$build/classes.jar"
if ($LASTEXITCODE -ne 0) { throw 'd8 failed' }

Write-Host '5/7 add classes.dex'
Copy-Item "$build/unsigned-base.apk" "$build/unsigned-with-dex.apk" -Force
& $jar uf "$build/unsigned-with-dex.apk" -C "$build/dex" classes.dex
if ($LASTEXITCODE -ne 0) { throw 'adding dex failed' }

Write-Host '6/7 zipalign'
& $zipalign -f -p 4 "$build/unsigned-with-dex.apk" "$build/aligned.apk"
if ($LASTEXITCODE -ne 0) { throw 'zipalign failed' }

Write-Host '7/7 apksigner'
$keystore = 'android/keystore/judian-sideload.keystore'
if (-not (Test-Path $keystore)) {
    Write-Host '   keystore not found: generating sideload key (password judian2026)'
    & $keytool -genkeypair -keystore $keystore -storepass judian2026 -keypass judian2026 -alias judian -keyalg RSA -keysize 2048 -validity 10000 -dname 'CN=Judian Story, OU=English Club, O=Judian, L=Local, ST=Local, C=CN' -noprompt 2>$null
    if ($LASTEXITCODE -ne 0) { throw 'keystore generation failed' }
}
$out = "release/judian-story-v$Version.apk"
& $apksigner sign --ks $keystore --ks-key-alias judian --ks-pass pass:judian2026 --key-pass pass:judian2026 --v1-signing-enabled true --v2-signing-enabled true --out $out "$build/aligned.apk"
if ($LASTEXITCODE -ne 0) { throw 'apksigner failed' }
& $apksigner verify $out
if ($LASTEXITCODE -ne 0) { throw 'apksigner verify failed' }
Write-Host "APK ready: $out ($([math]::Round((Get-Item $out).Length/1MB,2)) MB, versionCode $versionCode)"