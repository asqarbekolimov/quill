$ErrorActionPreference = 'Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
$env:EXPO_OFFLINE = '1'
$env:NODE_ENV = 'development'
$PSNativeCommandUseErrorActionPreference = $true
if (!(Test-Path modules/quill/android/src/main/jniLibs/arm64-v8a/libquill.so)) {
    & ./scripts/native.ps1
}
if (!(Test-Path android/gradlew.bat) -or !(Select-String -Quiet -Path android/app/build.gradle -SimpleMatch 'applicationIdSuffix ".local"')) {
    & ./node_modules/.bin/expo.cmd prebuild --platform android --no-install
}
Push-Location android
try {
    & ./gradlew.bat :app:assembleDebug --max-workers=4 '-PreactNativeDevServerPort=8097'
} finally { Pop-Location }
if ($env:QUILL_BUILD_ONLY -eq '1') { return }
if ((Invoke-RestMethod http://127.0.0.1:8097/status) -ne 'packager-status:running') {
    throw 'Avval npm run local komandasini ishga tushiring.'
}
adb reverse tcp:8097 tcp:8097
adb install --no-incremental -r android/app/build/outputs/apk/debug/app-debug.apk
adb shell am start -W -n uz.asqarbekdev.quill.local/uz.asqarbekdev.quill.MainActivity
