<p align="center">
  <img src="./quill-icon.png" width="104" height="104" alt="Quill app icon">
</p>

# Quill

[![Android build](https://github.com/asqarbekolimov/quill/actions/workflows/android.yml/badge.svg)](https://github.com/asqarbekolimov/quill/actions/workflows/android.yml)

**Offline voice typing for Android 13+** · ARM64 · [GPL-3.0-or-later](LICENSE)

Quill turns speech into text in compatible Android apps while you keep your usual keyboard. Tap the floating microphone, speak, and watch the transcript appear at the cursor. Tap again to stop.

The standalone APK runs without a computer or development server. Download your language packs once, then dictate offline. Choose Uzbek, English or Russian before reviewing the [privacy policy](docs/privacy-policy/index.html). Accept it to continue or decline to exit. Setup then walks you through microphone access, Android Accessibility and a suggested offline speech model. You can defer any of these last three steps. You can review it again in Settings and change the interface language independently of the spoken language.

[Get started](#get-started) · [Privacy](#privacy-and-permissions) · [Build an APK](#build-a-standalone-apk) · [Development](#local-development)

## Get started

1. Install a signed Quill APK on an ARM64 phone running Android 13 or later. To build one yourself, follow the [build instructions](#build-a-standalone-apk).
2. On first launch, review the privacy policy in your preferred language. Open **Tillar** (Languages) and download a language pack. The first download also installs the voice activity and language detection models.
3. Grant **Mikrofon** (Microphone) access. Tap **Suzuvchi mikrofon** (Floating microphone) and review the disclosure. To allow typing across apps, enable **Quill — ovoz bilan yozish** in Android's Accessibility settings.
4. Choose a language under **Gapirish tili** (Spoken language) or select **Avtomatik** (Automatic). For short phrases or a specific writing system, choose the language manually.
5. Tap the text field under **Ovoz bilan yozing** to try dictation. When the keyboard opens, tap the floating microphone to start and tap it again to finish. Drag the button up or down to reposition it.

Quill offers [37 downloadable packs](modules/quill/android/src/main/assets/catalog.json). Some include multiple languages. Automatic detection uses the beginning of your speech and selects from installed languages.

## Privacy and permissions

| Access | How Quill uses it |
| --- | --- |
| Microphone | Captures speech when you start dictation. TinyASR processes audio on the device. |
| Accessibility service | Identifies the active editor, shows the floating button, and checks text around the cursor to update the transcript. |
| Network | Downloads models from the pinned TinyASR revision. Quill checks each compressed file against its catalog before installing it. |
| Clipboard | Copies a draft when you tap **Nusxalash** (Copy). |

Quill keeps no dictation history. Once text enters another app, that app controls how it stores or sends the text. Quill leaves sending messages to you.

## Compatibility and troubleshooting

- **No microphone appears.** Check that the accessibility service is enabled and the on-screen keyboard is open. Quill skips password fields and non-text inputs. Some custom editors do not expose a compatible Android input connection.
- **The transcript appears as a draft.** Some editors cannot apply live updates. Check what was already inserted before copying the draft to avoid duplicating text.
- **Recording stops.** Switching fields or closing the keyboard ends the session. Tap the microphone in the new field to begin again.
- **Android restricts the service.** Some devices restrict accessibility access for sideloaded apps. Review the installation source and the permissions before enabling the service.

## Build a standalone APK

The included scripts target Windows with PowerShell 7. Run the commands from the project root.

| Tool | Tested configuration |
| --- | --- |
| JavaScript | Node.js 24 and npm |
| Android | JDK 17, SDK platforms 36 and 37, Build Tools 37.0.0, NDK 27.1, CMake and platform-tools |
| Native engine | Git, Rustup and Rust 1.97.0 with the ARM64 Android target |

Set `JAVA_HOME` and `ANDROID_HOME`. Make sure `pwsh`, `git`, `keytool`, `cargo` and `adb` are on your PATH. The first build needs network access for dependencies and the pinned TinyASR source.

```powershell
npm.cmd ci
rustup toolchain install 1.97.0
rustup target add aarch64-linux-android --toolchain 1.97.0
npm.cmd run native
npm.cmd run check
npm.cmd run apk
npm.cmd run verify
```

The signed release is written to **`dist/Quill.apk`**. Verification checks the signature, manifest, bundled JavaScript, model catalog, native library exports and APK alignment.

> [!IMPORTANT]
> The first release build creates a signing key and password in `.tools/`. Keep a secure backup outside the repository. Never commit or share these files. Android requires a matching signing identity to update an existing installation.

## CI and releases

[GitHub Actions](https://github.com/asqarbekolimov/quill/actions) checks TypeScript, builds TinyASR and verifies the standalone APK on pushes to `main`, pull requests targeting `main` and manual runs. Download the `quill-android` artifact for the APK and source archive. These test builds use temporary signing keys and cannot reliably update earlier installations.

For [GitHub Releases](https://github.com/asqarbekolimov/quill/releases), configure two repository Actions secrets before pushing a version tag.

| Secret | Value |
| --- | --- |
| `QUILL_KEYSTORE_BASE64` | Base64-encoded PKCS12 release keystore with key alias `quill` |
| `QUILL_STORE_PASSWORD` | ASCII password shared by the keystore and key |

Keep the same release key across updates. Increment the Android version code and set the version in `app.json` and the npm manifests. Push a tag matching the Expo version prefixed with `v`. A successful tag build publishes the APK and source archive. Missing signing secrets stop the tag build.

### Translations and policy updates

Edit the three dictionaries in `src/i18n/`. Run `node scripts/privacy-page.cjs` to regenerate the static privacy page. Publish the HTML at a public HTTPS URL before using that URL in Play Console. Increment `POLICY_VERSION` in QuillModule.kt when a revised policy needs renewed consent. Android service descriptions follow the system locale.

## Local development

Quill uses Expo SDK 58, React Native and a custom Kotlin module. Expo Go does not include the native module. For live UI changes, use the **Quill** debug build (package ID `uz.asqarbekdev.quill.local`), a separate debug app with its own permissions and language packs.

After installing the build prerequisites and dependencies, connect one Android device with USB debugging enabled. Start Metro in one terminal and leave it running.

```powershell
npm.cmd run local
```

In a second terminal, build and launch the debug app.

```powershell
npm.cmd run local:android
```

Metro listens on localhost port 8097. After reconnecting USB, run `adb reverse tcp:8097 tcp:8097`. Rebuild after Kotlin changes. Enable only one Quill accessibility service at a time to avoid duplicate buttons.

### Project layout

| Path | Purpose |
| --- | --- |
| [App.tsx](App.tsx) | App entry component and safe area provider |
| [src/screens/home/](src/screens/home/) | Home screen, language library and language picker |
| [src/components/](src/components/) | Shared UI components |
| [src/languages.ts](src/languages.ts) | Language names, pack ordering and search |
| [modules/quill/](modules/quill/) | TypeScript interface, Kotlin service, model management and JNI bridge |
| [withQuill.js](withQuill.js) | Expo configuration for generated Android files |
| [scripts/](scripts/) | Native compilation, APK signing, verification and source packaging |

Expo regenerates the root `android/` directory during prebuild. Keep persistent native changes in `modules/quill/` or the Expo config plugin. After building the native engine, run `npm.cmd run source` to create `dist/Quill-source.zip`.

### Device checks

1. Download a pack, turn on airplane mode, and dictate into the built-in test field.
2. Start with text on both sides of the cursor. Confirm that the surrounding text remains intact and the final transcript appears only once.
3. Switch fields, close and reopen the keyboard, and check that recording stops and the button returns when appropriate.
4. Try a messaging app, a browser form and a notes editor. When reporting issues, include the device, Android version, app and field type. Omit private text and audio.

## Credits and license

Quill is licensed under [GPL-3.0-or-later](LICENSE).

- [TinyASR engine](https://github.com/dkaraush/tinyasr/tree/f8b2a9bf607c81cd55e8e72ab906c7a5ad2090f7) and [Telegram TinyASR models](https://huggingface.co/TelegramMessenger/TinyASR) provide on-device speech recognition.
- Silero VAD detects speech activity. TinyLID identifies the spoken language.
