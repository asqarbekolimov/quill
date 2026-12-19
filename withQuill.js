const { withGradleProperties, withAppBuildGradle } = require('expo/config-plugins')
module.exports = (config) =>
  withAppBuildGradle(
    withGradleProperties(config, (c) => {
      for (const [key, value] of Object.entries({
        'android.minSdkVersion': '33',
        reactNativeArchitectures: 'arm64-v8a',
        'android.enableMinifyInReleaseBuilds': 'false',
      })) {
        c.modResults = c.modResults.filter((x) => x.key !== key)
        c.modResults.push({ type: 'property', key, value })
      }
      return c
    }),
    (c) => {
      c.modResults.contents = c.modResults.contents.replace(
        /minSdk(?:Version)?\s+rootProject\.ext\.minSdkVersion/,
        'minSdkVersion 33',
      )
      if (!c.modResults.contents.includes('CMAKE_OBJECT_PATH_MAX')) {
        c.modResults.contents +=
          '\nandroid.defaultConfig.externalNativeBuild.cmake.arguments "-DCMAKE_OBJECT_PATH_MAX=255"\n'
      }
      if (!c.modResults.contents.includes('QUILL_STORE')) {
        c.modResults.contents += `
if (System.getenv("QUILL_STORE")) {
    android.signingConfigs.create("personal") {
        storeFile file(System.getenv("QUILL_STORE"))
        storePassword System.getenv("QUILL_PASS")
        keyAlias "quill"
        keyPassword System.getenv("QUILL_PASS")
    }
    android.buildTypes.release.signingConfig = android.signingConfigs.personal
}
`
      }
      if (!c.modResults.contents.includes('applicationIdSuffix ".local"')) {
        c.modResults.contents += `
android.buildTypes.debug {
    applicationIdSuffix ".local"
}
android.sourceSets.debug.res.srcDir("../../local-res")
`
      }
      return c
    },
  )

const configureQuill = module.exports
const { withAndroidStyles, withMainActivity } = require('expo/config-plugins')
module.exports = (config) =>
  withMainActivity(
    withAndroidStyles(configureQuill(config), (c) => {
      const launch = c.modResults.resources.style.find((s) => s.$.name === 'Theme.App.SplashScreen')
      const items = {
        'android:windowBackground': '#191036',
        'android:windowSplashScreenBackground': '#191036',
        'android:windowSplashScreenAnimatedIcon': '@mipmap/ic_launcher',
      }
      launch.item = (launch.item || []).filter((i) => !(i.$.name in items))
      for (const [name, value] of Object.entries(items)) launch.item.push({ $: { name }, _: value })
      return c
    }),
    (c) => {
      const src = c.modResults.contents
      if (!src.includes('splashScreen.setOnExitAnimationListener')) {
        c.modResults.contents = src.replace(
          'super.onCreate(null)',
          `super.onCreate(null)
    splashScreen.setOnExitAnimationListener { splash ->
      splash.animate().alpha(0f).setDuration(220L).withEndAction { splash.remove() }.start()
    }`,
        )
      }
      return c
    },
  )
