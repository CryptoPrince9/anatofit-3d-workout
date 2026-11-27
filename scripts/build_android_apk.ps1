$ErrorActionPreference = 'Stop'

$ProjectRoot = "D:\Antigravity\scratch\anatofit"
$ApkSrc      = "$ProjectRoot\android-apk"
$BuildDir    = "$ProjectRoot\android-apk\build"
$DistDir     = "$ProjectRoot\dist"

$JavaBin     = "C:\Program Files\Microsoft\jdk-17.0.17.10-hotspot\bin"
$BuildTools  = "D:\Android\Sdk\build-tools\34.0.0"
$AndroidJar  = "D:\Android\Sdk\platforms\android-34\android.jar"

$Aapt2       = "$BuildTools\aapt2.exe"
$D8          = "$BuildTools\d8.bat"
$ZipAlign    = "$BuildTools\zipalign.exe"
$ApkSigner   = "$BuildTools\apksigner.bat"
$Javac       = "$JavaBin\javac.exe"
$KeyTool     = "$JavaBin\keytool.exe"

# Copy shared 60 FPS 3D anatomy engine into APK bundled assets
Copy-Item -Force "$ProjectRoot\web-preview\anatomy3d.js" "$ApkSrc\assets\www\anatomy3d.js"

if (Test-Path $BuildDir) { Remove-Item -Recurse -Force $BuildDir }
New-Item -ItemType Directory -Force -Path "$BuildDir\compiled_res", "$BuildDir\gen", "$BuildDir\classes", "$BuildDir\dex", $DistDir | Out-Null

Write-Output "[1/6] Compiling Android resources with aapt2..."
& $Aapt2 compile --dir "$ApkSrc\res" -o "$BuildDir\compiled_res\resources.zip"
if ($LASTEXITCODE -ne 0) { throw "aapt2 compile failed" }

Write-Output "[2/6] Linking manifest and resources..."
& $Aapt2 link `
    -I $AndroidJar `
    --manifest "$ApkSrc\AndroidManifest.xml" `
    --java "$BuildDir\gen" `
    --auto-add-overlay `
    -o "$BuildDir\anatofit-unaligned.apk" `
    "$BuildDir\compiled_res\resources.zip"
if ($LASTEXITCODE -ne 0) { throw "aapt2 link failed" }

Write-Output "[3/6] Compiling Java native bridge & R.java (Java 11 bytecode)..."
$JavaFiles = Get-ChildItem -Path "$ApkSrc\src", "$BuildDir\gen" -Recurse -Filter "*.java" | Select-Object -ExpandProperty FullName
& $Javac --release 11 -cp $AndroidJar -d "$BuildDir\classes" $JavaFiles
if ($LASTEXITCODE -ne 0) { throw "javac failed" }

Write-Output "[4/6] Compiling bytecode to Android DEX & packing POSIX forward-slash assets..."
$ClassFiles = Get-ChildItem -Path "$BuildDir\classes" -Recurse -Filter "*.class" | Select-Object -ExpandProperty FullName
& $D8 --lib $AndroidJar --min-api 24 --output "$BuildDir\dex" $ClassFiles
if ($LASTEXITCODE -ne 0) { throw "d8 failed" }

# Pack classes.dex and assets/www/* using strict POSIX forward slashes ('/') required by Android AssetManager
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$ApkStream = [System.IO.File]::Open("$BuildDir\anatofit-unaligned.apk", [System.IO.FileMode]::Open, [System.IO.FileAccess]::ReadWrite)
$Zip = New-Object System.IO.Compression.ZipArchive($ApkStream, [System.IO.Compression.ZipArchiveMode]::Update)
try {
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
        $Zip, "$BuildDir\dex\classes.dex", "classes.dex", [System.IO.Compression.CompressionLevel]::Optimal
    ) | Out-Null
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
        $Zip, "$ApkSrc\assets\www\index.html", "assets/www/index.html", [System.IO.Compression.CompressionLevel]::Optimal
    ) | Out-Null
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
        $Zip, "$ApkSrc\assets\www\anatomy3d.js", "assets/www/anatomy3d.js", [System.IO.Compression.CompressionLevel]::Optimal
    ) | Out-Null
} finally {
    $Zip.Dispose()
    $ApkStream.Dispose()
}

Write-Output "[5/6] Page-aligning APK with zipalign..."
$AlignedApk = "$BuildDir\anatofit-aligned.apk"
& $ZipAlign -p -f 4 "$BuildDir\anatofit-unaligned.apk" $AlignedApk
if ($LASTEXITCODE -ne 0) { throw "zipalign failed" }

Write-Output "[6/6] Signing APK (V1 + V2 + V3 schemes) & verifying..."
$AndroidDotDir = "$env:USERPROFILE\.android"
if (-not (Test-Path $AndroidDotDir)) { New-Item -ItemType Directory -Force -Path $AndroidDotDir | Out-Null }
$DebugKeystore = "$AndroidDotDir\debug.keystore"
if (-not (Test-Path $DebugKeystore)) {
    & $KeyTool -genkeypair -v `
        -keystore $DebugKeystore `
        -storepass "android" `
        -alias "androiddebugkey" `
        -keypass "android" `
        -keyalg RSA -keysize 2048 -validity 10000 `
        -dname "CN=Android Debug,O=Android,C=US" | Out-Null
}

$FinalApk = "$DistDir\AnatoFit-v1.0.0.apk"
& $ApkSigner sign `
    --ks $DebugKeystore `
    --ks-key-alias "androiddebugkey" `
    --ks-pass "pass:android" `
    --key-pass "pass:android" `
    --v1-signing-enabled true `
    --v2-signing-enabled true `
    --v3-signing-enabled true `
    --out $FinalApk `
    $AlignedApk
if ($LASTEXITCODE -ne 0) { throw "apksigner sign failed" }

Copy-Item -Force $FinalApk "$ProjectRoot\AnatoFit-v1.0.0.apk"

& $ApkSigner verify --verbose $FinalApk
if ($LASTEXITCODE -ne 0) { throw "apksigner verify failed" }

Write-Output "=== VERIFIED POSIX APK ENTRIES ==="
& "$JavaBin\jar.exe" tf $FinalApk
$SizeKb = [math]::Round((Get-Item $FinalApk).Length / 1KB, 1)
Write-Output "SUCCESS! Signed Android APK ready: $FinalApk ($SizeKb KB)"
