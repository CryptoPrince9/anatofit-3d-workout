$ErrorActionPreference = 'Stop'

$ProjectRoot = "D:\Antigravity\scratch\anatofit"
$ApkSrc      = "$ProjectRoot\android-apk"
$BuildDir    = "$ProjectRoot\android-apk\build-uptodown"
$StoreDir    = "$ProjectRoot\store-release"

$JavaBin     = "C:\Program Files\Microsoft\jdk-17.0.17.10-hotspot\bin"
$BuildTools  = "D:\Android\Sdk\build-tools\34.0.0"
$AndroidJar  = "D:\Android\Sdk\platforms\android-34\android.jar"

$Aapt2       = "$BuildTools\aapt2.exe"
$D8          = "$BuildTools\d8.bat"
$ZipAlign    = "$BuildTools\zipalign.exe"
$ApkSigner   = "$BuildTools\apksigner.bat"
$Javac       = "$JavaBin\javac.exe"

$OldPkg = "com.anatofit.homeworkout"
$NewPkg = "com.anatofit.nativecoach"

if (Test-Path $BuildDir) { Remove-Item -Recurse -Force $BuildDir }
New-Item -ItemType Directory -Force -Path "$BuildDir\compiled_res", "$BuildDir\gen", "$BuildDir\src\com\anatofit\nativecoach", "$BuildDir\classes", "$BuildDir\dex", $StoreDir | Out-Null

# Stage manifest & Java sources under com.anatofit.nativecoach (versionCode 1 for fresh Uptodown app)
$ManifestText = (Get-Content -Raw -Encoding UTF8 "$ApkSrc\AndroidManifest.xml") `
    -replace [regex]::Escape($OldPkg), $NewPkg `
    -replace 'android:versionCode="2"', 'android:versionCode="1"'
[System.IO.File]::WriteAllText("$BuildDir\AndroidManifest.xml", $ManifestText, (New-Object System.Text.UTF8Encoding($false)))

foreach ($jf in (Get-ChildItem "$ApkSrc\src\com\anatofit\homeworkout\*.java")) {
    $srcText = (Get-Content -Raw -Encoding UTF8 $jf.FullName) -replace [regex]::Escape($OldPkg), $NewPkg
    [System.IO.File]::WriteAllText("$BuildDir\src\com\anatofit\nativecoach\$($jf.Name)", $srcText, (New-Object System.Text.UTF8Encoding($false)))
}

Write-Output "[1/6] Compiling Android resources..."
& $Aapt2 compile --dir "$ApkSrc\res" -o "$BuildDir\compiled_res\resources.zip"
if ($LASTEXITCODE -ne 0) { throw "aapt2 compile failed" }

Write-Output "[2/6] Linking manifest for $NewPkg..."
& $Aapt2 link `
    -I $AndroidJar `
    --manifest "$BuildDir\AndroidManifest.xml" `
    --java "$BuildDir\gen" `
    --auto-add-overlay `
    -o "$BuildDir\anatofit-nativecoach-unaligned.apk" `
    "$BuildDir\compiled_res\resources.zip"
if ($LASTEXITCODE -ne 0) { throw "aapt2 link failed" }

Write-Output "[3/6] Compiling 6 native Java classes..."
$JavaFiles = Get-ChildItem -Path "$BuildDir\src", "$BuildDir\gen" -Recurse -Filter "*.java" | Select-Object -ExpandProperty FullName
& $Javac --release 11 -cp $AndroidJar -d "$BuildDir\classes" $JavaFiles
if ($LASTEXITCODE -ne 0) { throw "javac failed" }

Write-Output "[4/6] Building DEX and packing assets..."
$ClassFiles = Get-ChildItem -Path "$BuildDir\classes" -Recurse -Filter "*.class" | Select-Object -ExpandProperty FullName
& $D8 --release --lib $AndroidJar --min-api 24 --output "$BuildDir\dex" $ClassFiles
if ($LASTEXITCODE -ne 0) { throw "d8 failed" }

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$ApkStream = [System.IO.File]::Open("$BuildDir\anatofit-nativecoach-unaligned.apk", [System.IO.FileMode]::Open, [System.IO.FileAccess]::ReadWrite)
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

Write-Output "[5/6] Aligning & signing APK..."
$AlignedApk = "$BuildDir\anatofit-nativecoach-aligned.apk"
& $ZipAlign -p -f 4 "$BuildDir\anatofit-nativecoach-unaligned.apk" $AlignedApk
if ($LASTEXITCODE -ne 0) { throw "zipalign failed" }

$VaultDir  = "$env:USERPROFILE\.android"
$ReleaseKs = "$VaultDir\anatofit-production-release.jks"
$PassFile  = "$VaultDir\anatofit-production-ks.txt"
$KsSecret  = (Get-Content -Path $PassFile -Raw).Trim()

$ReleaseApk = "$StoreDir\AnatoFit-NativeCoach-v1.0.1-release.apk"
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
if ($LASTEXITCODE -ne 0) { throw "apksigner sign failed" }

Write-Output "[6/6] Verifying signature & manifest..."
& $ApkSigner verify --verbose $ReleaseApk
if ($LASTEXITCODE -ne 0) { throw "apksigner verify failed" }

& $Aapt2 dump badging $ReleaseApk | Select-Object -First 15
$SizeKb = [math]::Round((Get-Item $ReleaseApk).Length / 1KB, 1)
Write-Output "UPTODOWN NATIVE APK VERIFIED: $ReleaseApk ($SizeKb KB)"
