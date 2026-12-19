$ErrorActionPreference='Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
$env:NODE_ENV='production'
if (!(Test-Path modules/quill/android/src/main/jniLibs/arm64-v8a/libquill.so)) { & ./scripts/native.ps1 }
& npx.cmd expo prebuild --platform android --no-install
if ($LASTEXITCODE) {throw 'Expo prebuild failed'}
# Separate personal signing identity. Keep this local directory private and backed up.
$sign=Join-Path $PWD '.tools'
New-Item $sign -ItemType Directory -Force | Out-Null
$key=Join-Path $sign 'quill.p12'
$secret=Join-Path $sign 'password'
if (!(Test-Path $key)) {
    if (!(Test-Path $secret)) {
        [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32)) | Set-Content $secret -NoNewline -Encoding ascii
    }
    & keytool -genkeypair -alias quill -keyalg RSA -keysize 3072 -storetype PKCS12 -keystore $key -storepass:file $secret -validity 10000 -dname 'CN=Quill Personal'
    if ($LASTEXITCODE) {throw 'Key generation failed'}
}
$env:QUILL_STORE=$key
$env:QUILL_PASS=Get-Content $secret -Raw
Push-Location android
try{
    & .\gradlew.bat :app:assembleRelease --max-workers=3 --no-daemon '-Pandroid.enableMinifyInReleaseBuilds=false'
    if ($LASTEXITCODE) {throw 'Android build failed'}
} finally {
    Pop-Location
    Remove-Item Env:QUILL_PASS,Env:QUILL_STORE
}
New-Item dist -ItemType Directory -Force | Out-Null
Copy-Item android/app/build/outputs/apk/release/app-release.apk dist/Quill.apk
