import { Image, Pressable, ScrollView, StyleSheet, Text, View, useColorScheme } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { useTranslation } from 'react-i18next'
import { Icon } from '../components/icon'
import { SetupHeader } from '../components/setup-header'
import { localeNames, setLanguage, type Locale } from '../i18n'

const wave = [5, 9, 6, 14, 24, 13, 9, 22, 38, 26, 12, 19, 42, 58, 32, 15]
function Wave({ reverse = false }: { reverse?: boolean }) {
  return (
    <View style={s.wave}>
      {(reverse ? [...wave].reverse() : wave).map((height, i) => (
        <View
          key={i}
          style={{
            width: 3,
            height,
            borderRadius: 3,
            backgroundColor: reverse ? '#9281ff' : '#7862f4',
            opacity: 0.2 + 0.045 * (reverse ? 15 - i : i),
          }}
        />
      ))}
    </View>
  )
}

export function LanguageScreen({ welcome, onClose }: { welcome: boolean; onClose: () => void }) {
  const { t, i18n } = useTranslation()
  const dark = useColorScheme() === 'dark'
  const ink = dark ? '#f6f5ff' : '#17192a',
    body = dark ? '#bdbece' : '#56596e',
    accent = dark ? '#c2b6ff' : '#5035bf'
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: dark ? '#101117' : '#f7f7fd' }}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <SetupHeader step={welcome ? 1 : undefined} back={welcome ? undefined : onClose} />
      <ScrollView contentContainerStyle={s.page}>
        {welcome && (
          <>
            <View style={s.art} accessible={false} importantForAccessibility="no-hide-descendants">
              <Wave />
              <Image source={require('../../quill-icon.png')} style={s.logo} />
              <Wave reverse />
            </View>
            <Text accessibilityRole="header" style={[s.title, { color: ink }]}>
              {t('welcome')}
            </Text>
            <Text style={[s.caption, { color: body }]}>{t('welcomeVoice')}</Text>
          </>
        )}
        <Text accessibilityRole="header" style={[s.label, { color: ink }]}>
          {t('appLanguage')}
        </Text>
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={t('appLanguage')}
          style={{ gap: 10 }}
        >
          {(Object.keys(localeNames) as Locale[]).map((code) => {
            const selected = i18n.language === code
            return (
              <Pressable
                key={code}
                accessibilityRole="radio"
                accessibilityLabel={localeNames[code]}
                accessibilityState={{ checked: selected }}
                onPress={() => {
                  if (!selected) setLanguage(code)
                }}
                style={({ pressed }) => [
                  s.option,
                  {
                    backgroundColor: selected
                      ? dark
                        ? '#282342'
                        : '#eeebff'
                      : dark
                        ? '#1c1e29'
                        : 'white',
                    borderColor: selected
                      ? dark
                        ? '#a799ff'
                        : '#684add'
                      : dark
                        ? '#313344'
                        : '#e4e4ef',
                    opacity: pressed ? 0.75 : 1,
                  },
                ]}
              >
                <View
                  style={[
                    s.tile,
                    { backgroundColor: selected ? '#6043d7' : dark ? '#2c2e40' : '#f1f1fa' },
                  ]}
                >
                  <Text
                    allowFontScaling={false}
                    style={[s.code, { color: selected ? 'white' : body }]}
                  >
                    {code.toUpperCase()}
                  </Text>
                </View>
                <Text style={[s.name, { color: selected ? accent : ink }]}>
                  {localeNames[code]}
                </Text>
                <View
                  style={[
                    s.radio,
                    {
                      backgroundColor: selected ? '#6043d7' : 'transparent',
                      borderColor: selected ? '#6043d7' : dark ? '#79798c' : '#9495ad',
                    },
                  ]}
                >
                  {selected && <Icon name="check" size={16} color="white" />}
                </View>
              </Pressable>
            )
          })}
        </View>
        <View style={s.hint}>
          <Icon name="mic" size={17} color={body} />
          <Text style={[s.note, { color: body }]}>{t('welcomeLang')}</Text>
        </View>
      </ScrollView>
      <View style={s.footer}>
        <Pressable
          accessibilityRole="button"
          onPress={onClose}
          style={({ pressed }) => [s.primary, { backgroundColor: pressed ? '#4425ab' : '#583aca' }]}
        >
          <Text style={s.action}>{t(welcome ? 'nextStep' : 'close')}</Text>
          {welcome && <Icon name="next" color="white" size={20} />}
        </Pressable>
      </View>
    </SafeAreaView>
  )
}
const s = StyleSheet.create({
  page: {
    flexGrow: 1,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 22,
    paddingBottom: 14,
  },
  art: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginTop: 20,
    marginBottom: 18,
  },
  wave: {
    flexShrink: 1,
    maxWidth: 108,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  logo: { width: 74, height: 74, borderRadius: 22 },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.85,
  },
  caption: {
    fontSize: 16,
    lineHeight: 23,
    textAlign: 'center',
    marginTop: 9,
    maxWidth: 390,
    alignSelf: 'center',
  },
  label: { fontSize: 18, fontWeight: '700', marginTop: 26, marginBottom: 13 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 68,
    paddingVertical: 11,
    paddingHorizontal: 15,
    borderRadius: 18,
    borderWidth: 1.5,
  },
  tile: { width: 40, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  code: { fontSize: 14, fontWeight: '800', letterSpacing: 0.4 },
  name: { fontSize: 18, fontWeight: '600', flex: 1 },
  radio: {
    width: 23,
    height: 23,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: { flexDirection: 'row', gap: 8, marginTop: 16, alignItems: 'flex-start' },
  note: { fontSize: 14, lineHeight: 20, flex: 1 },
  footer: {
    width: '100%',
    alignSelf: 'center',
    maxWidth: 640,
    paddingHorizontal: 22,
    paddingTop: 8,
    paddingBottom: 18,
  },
  primary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    minHeight: 56,
    padding: 14,
    borderRadius: 17,
  },
  action: { color: 'white', fontSize: 17, fontWeight: '700', flexShrink: 1 },
})
