$ErrorActionPreference = 'Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
New-Item dist -ItemType Directory -Force | Out-Null
tar.exe -a -cf dist/Quill-source.zip .gitignore README.md LICENSE package.json package-lock.json tsconfig.json index.ts App.tsx app.json quill-icon.png withQuill.js scripts src docs/privacy-policy local-res modules/quill/index.ts modules/quill/android/src/main/cpp modules/quill/expo-module.config.json modules/quill/android/build.gradle modules/quill/android/consumer-rules.pro modules/quill/android/src/main/AndroidManifest.xml modules/quill/android/src/main/assets modules/quill/android/src/main/java modules/quill/android/src/main/res vendor/engine/Cargo.toml vendor/engine/LICENSE vendor/engine/README.md vendor/engine/src vendor/engine/include
if ($LASTEXITCODE) {throw 'Archive failed'}
