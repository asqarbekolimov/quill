$ErrorActionPreference='Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
$rev='f8b2a9bf607c81cd55e8e72ab906c7a5ad2090f7'
if (!(Test-Path vendor/engine/Cargo.toml)) {
 git clone --filter=blob:none --sparse --no-checkout https://github.com/dkaraush/tinyasr.git vendor/engine
 if ($LASTEXITCODE) { throw 'TinyASR clone failed' }
 git -C vendor/engine sparse-checkout set src include
 if ($LASTEXITCODE) { throw 'TinyASR sparse checkout failed' }
 git -C vendor/engine checkout --detach $rev
 if ($LASTEXITCODE) { throw 'TinyASR checkout failed' }
}
if ((Test-Path vendor/engine/.git) -and (git -C vendor/engine rev-parse HEAD) -ne $rev) { throw 'Wrong TinyASR revision' }
cargo +1.97.0 build --manifest-path vendor/engine/Cargo.toml --target aarch64-linux-android --release --features c-api
if ($LASTEXITCODE) {throw 'Rust build failed'}
$out='modules/quill/android/src/main/jniLibs/arm64-v8a'
New-Item $out -Type Directory -Force | Out-Null
$ndk=Join-Path $env:ANDROID_HOME 'ndk/27.1.12297006'
& "$ndk/toolchains/llvm/prebuilt/windows-x86_64/bin/clang.exe" --target=aarch64-linux-android33 -shared -O2 -fPIC -Ivendor/engine/include modules/quill/android/src/main/cpp/native.c vendor/engine/target/aarch64-linux-android/release/libtinyasr.a -ldl -lm -llog '-Wl,-z,max-page-size=16384' '-Wl,--no-undefined' '-Wl,--exclude-libs,ALL' -s -o "$out/libquill.so"
if ($LASTEXITCODE) {throw 'Link failed'}
