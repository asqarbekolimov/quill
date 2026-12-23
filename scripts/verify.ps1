$ErrorActionPreference='Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
$apk=(Resolve-Path dist/Quill.apk).Path
$tools=Join-Path $env:ANDROID_HOME 'build-tools/37.0.0'
& "$tools/apksigner.bat" verify --verbose --print-certs $apk
if ($LASTEXITCODE) {throw 'Invalid APK signature'}
$info=& "$tools/aapt.exe" dump badging $apk
$info | Select-String '^package:|^sdkVersion|^targetSdkVersion|^native-code|uses-permission:'
foreach ($required in @("package: name='uz.asqarbekdev.quill'","sdkVersion:'33'",'arm64-v8a','android.permission.RECORD_AUDIO')){
 if (!($info -match ([regex]::Escape($required)))){throw "Missing $required"}
}
if ($info -match 'SYSTEM_ALERT_WINDOW|READ_EXTERNAL_STORAGE|WRITE_EXTERNAL_STORAGE'){throw 'Unnecessary permissions'}
$tree=& "$tools/aapt.exe" dump xmltree $apk AndroidManifest.xml
foreach ($required in @('uz.quill.Dictation','android.permission.BIND_ACCESSIBILITY_SERVICE')){
 if (!($tree -match $required)){throw "Missing service $required"}
}
$zip=[IO.Compression.ZipFile]::OpenRead($apk)
try{
 foreach($entry in @('assets/index.android.bundle','lib/arm64-v8a/libquill.so','assets/catalog.json')){
   if(!$zip.GetEntry($entry).Length){throw "Missing $entry"}
 }
 $reader=[IO.StreamReader]::new($zip.GetEntry('assets/catalog.json').Open())
 $catalog=$reader.ReadToEnd() | ConvertFrom-Json
 $reader.Dispose()
 if($catalog.packs.Count -ne 37){throw 'Catalog size'}
 foreach($pack in $catalog.packs){
   if(!$pack.langs.Count -or $catalog.hashes.($pack.id) -notmatch '^[0-9a-f]{40}$'){throw $pack.id}
 }
 foreach($lang in @('uz-Latn','uz-Cyrl','en','ru','zh-Hans','ja')){
    if($lang -notin $catalog.packs.langs){throw $lang}
 }
}finally{$zip.Dispose()}
$readelf=Join-Path $env:ANDROID_HOME 'ndk/27.1.12297006/toolchains/llvm/prebuilt/windows-x86_64/bin/llvm-readelf.exe'
$lib='modules/quill/android/src/main/jniLibs/arm64-v8a/libquill.so'
$exports=& $readelf -Ws $lib
foreach($symbol in 'open','feed','close','detect'){
 if(!($exports -match "Java_uz_quill_Engine_$symbol")){throw "Missing $symbol"}
}
& "$tools/zipalign.exe" -c -P 16 4 $apk
if ($LASTEXITCODE) {throw 'ZIP alignment failed'}
Get-FileHash $apk
'APK checks passed'
