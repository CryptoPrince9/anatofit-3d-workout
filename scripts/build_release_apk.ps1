$ErrorActionPreference = 'Stop'

$ProjectRoot = "D:\Antigravity\scratch\anatofit"
$ApkSrc      = "$ProjectRoot\android-apk"
$BuildDir    = "$ProjectRoot\android-apk\build-release"
$DistDir     = "$ProjectRoot\dist"
$StoreDir    = "$ProjectRoot\store-release"

$JavaBin     = "C:\Program Files\Microsoft\jdk-17.0.17.10-hotspot\bin"
$BuildTools  = "D:\Android\Sdk\build-tools\34.0.0"
$AndroidJar  = "D:\Android\Sdk\platforms\android-34\android.jar"

$Aapt2       = "$BuildTools\aapt2.exe"
$D8          = "$BuildTools\d8.bat"
$ZipAlign    = "$BuildTools\zipalign.exe"
$ApkSigner   = "$BuildTools\apksigner.bat"
$Javac       = "$JavaBin\javac.exe"
$KeyTool     = "$JavaBin\keytool.exe"

# Sync latest 3D engine & remote live ad engine into APK bundled assets
Copy-Item -Force "$ProjectRoot\web-preview\anatomy3d.js" "$ApkSrc\assets\www\anatomy3d.js"
Copy-Item -Force "$ProjectRoot\web-preview\monetization.js" "$ApkSrc\assets\www\monetization.js"
Copy-Item -Force "$ProjectRoot\web-preview\monetization-config.json" "$ApkSrc\assets\www\monetization-config.json"

if (Test-Path $BuildDir) { Remove-Item -Recurse -Force $BuildDir }
New-Item -ItemType Directory -Force -Path "$BuildDir\compiled_res", "$BuildDir\gen", "$BuildDir\classes", "$BuildDir\dex", $DistDir, $StoreDir | Out-Null

Write-Output "[1/6] Compiling Android release resources..."
& $Aapt2 compile --dir "$ApkSrc\res" -o "$BuildDir\compiled_res\resources.zip"
if ($LASTEXITCODE -ne 0) { throw "aapt2 compile failed" }

Write-Output "[2/6] Linking production manifest (debuggable=false)..."
& $Aapt2 link `
    -I $AndroidJar `
    --manifest "$ApkSrc\AndroidManifest.xml" `
    --java "$BuildDir\gen" `
    --auto-add-overlay `
    -o "$BuildDir\anatofit-unaligned.apk" `
    "$BuildDir\compiled_res\resources.zip"
if ($LASTEXITCODE -ne 0) { throw "aapt2 link failed" }

Write-Output "[3/6] Compiling Java native bridge..."
$JavaFiles = Get-ChildItem -Path "$ApkSrc\src", "$BuildDir\gen" -Recurse -Filter "*.java" | Select-Object -ExpandProperty FullName
& $Javac --release 11 -cp $AndroidJar -d "$BuildDir\classes" $JavaFiles
if ($LASTEXITCODE -ne 0) { throw "javac failed" }

Write-Output "[4/6] Compiling release DEX & packing POSIX assets..."
$ClassFiles = Get-ChildItem -Path "$BuildDir\classes" -Recurse -Filter "*.class" | Select-Object -ExpandProperty FullName
& $D8 --release --lib $AndroidJar --min-api 24 --output "$BuildDir\dex" $ClassFiles
if ($LASTEXITCODE -ne 0) { throw "d8 failed" }

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$ApkStream = [System.IO.File]::Open("$BuildDir\anatofit-unaligned.apk", [System.IO.FileMode]::Open, [System.IO.FileAccess]::ReadWrite)
$Zip = New-Object System.IO.Compression.ZipArchive($ApkStream, [System.IO.Compression.ZipArchiveMode]::Update)
try {
    foreach ($pair in @(
        @("$BuildDir\dex\classes.dex", "classes.dex"),
        @("$ApkSrc\assets\www\index.html", "assets/www/index.html"),
        @("$ApkSrc\assets\www\anatomy3d.js", "assets/www/anatomy3d.js"),
        @("$ApkSrc\assets\www\monetization.js", "assets/www/monetization.js"),
        @("$ApkSrc\assets\www\monetization-config.json", "assets/www/monetization-config.json")
    )) {
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
            $Zip, $pair[0], $pair[1], [System.IO.Compression.CompressionLevel]::Optimal
        ) | Out-Null
    }
} finally {
    $Zip.Dispose()
    $ApkStream.Dispose()
}

Write-Output "[5/6] Page-aligning Release APK..."
$AlignedApk = "$BuildDir\anatofit-release-aligned.apk"
& $ZipAlign -p -f 4 "$BuildDir\anatofit-unaligned.apk" $AlignedApk
if ($LASTEXITCODE -ne 0) { throw "zipalign failed" }

Write-Output "[6/6] Signing with Production Release Keystore (stored outside Git in ~/.android)..."
$VaultDir = "$env:USERPROFILE\.android"
if (-not (Test-Path $VaultDir)) { New-Item -ItemType Directory -Force -Path $VaultDir | Out-Null }
$ReleaseKs = "$VaultDir\anatofit-production-release.jks"
$PassFile  = "$VaultDir\anatofit-production-ks.txt"

if (-not (Test-Path $PassFile)) {
    $RngBytes = New-Object byte[] 18
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($RngBytes)
    $GeneratedPass = [Convert]::ToBase64String($RngBytes)
    Set-Content -Path $PassFile -Value $GeneratedPass -NoNewline
}
$KsSecret = (Get-Content -Path $PassFile -Raw).Trim()

if (-not (Test-Path $ReleaseKs)) {
    & $KeyTool -genkeypair -v `
        -storetype PKCS12 `
        -keystore $ReleaseKs `
        -storepass $KsSecret `
        -alias "anatofit_release" `
        -keypass $KsSecret `
        -keyalg RSA -keysize 2048 -validity 10000 `
        -dname "CN=AnatoFit Mobile Publisher, OU=Fitness Apps, O=AnatoFit Studio, L=Cairo, C=EG" | Out-Null
}

$ReleaseApk = "$StoreDir\AnatoFit-v1.0.0-release.apk"
& $ApkSigner sign `
    --ks $ReleaseKs `
    --ks-key-alias "anatofit_release" `
    --ks-pass "pass:$KsSecret" `
    --key-pass "pass:$KsSecret" `
    --v1-signing-enabled true `
    --v2-signing-enabled true `
    --v3-signing-enabled true `
    --out $ReleaseApk `
    $AlignedApk
if ($LASTEXITCODE -ne 0) { throw "apksigner release sign failed" }

# Also update dist/AnatoFit-v1.0.0.apk and root copy so Wi-Fi downloads get the Store-Ready Release APK
Copy-Item -Force $ReleaseApk "$DistDir\AnatoFit-v1.0.0.apk"
Copy-Item -Force $ReleaseApk "$ProjectRoot\AnatoFit-v1.0.0.apk"

& $ApkSigner verify --verbose --print-certs $ReleaseApk
if ($LASTEXITCODE -ne 0) { throw "apksigner verify failed" }

$SizeKb = [math]::Round((Get-Item $ReleaseApk).Length / 1KB, 1)
Write-Output "RELEASE APK VERIFIED: $ReleaseApk ($SizeKb KB)"
