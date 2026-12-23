import { useState } from 'react'
import {
  Alert,
  BackHandler,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { useTranslation } from 'react-i18next'
import { SetupHeader } from '../components/setup-header'
import { preferences } from '../i18n'
import { Icon } from '../components/icon'

const mail = 'info@asqarbekdev.uz'
const sections = [
  ['voiceTitle', 'voiceBody'],
  ['fieldTitle', 'fieldBody'],
  ['netTitle', 'netBody'],
  ['dataTitle', 'dataBody'],
] as const

function useColors() {
  const dark = useColorScheme() === 'dark'
  return {
    dark,
    bg: dark ? '#101117' : '#f7f7fd',
    surface: dark ? '#1c1e29' : 'white',
    ink: dark ? '#f6f5ff' : '#17192a',
    body: dark ? '#c4c5d7' : '#50516a',
    accent: dark ? '#c0b7ff' : '#5035bf',
    tint: dark ? '#2b2649' : '#eae6ff',
    line: dark ? '#3a3b4b' : '#e2e2ed',
  }
}

export function PrivacyScreen({
  onClose,
  onAccept,
}: {
  onClose: () => void
  onAccept: () => void
}) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [reviewed, setReviewed] = useState(false)
  const c = useColors()
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={c.dark ? 'light' : 'dark'} />
      <SetupHeader step={2} back={onClose} />
      <ScrollView contentContainerStyle={[s.width, s.page]}>
        <View style={s.summary}>
          <View style={[s.symbol, { backgroundColor: c.tint }]}>
            <Icon name="lock" size={32} color={c.accent} />
          </View>
          <Text accessibilityRole="header" style={[s.heading, { color: c.ink }]}>
            {t('privacy')}
          </Text>
          <Text style={[s.text, { color: c.ink }]}>{t('summary')}</Text>
          <Text style={[s.text, { color: c.body }]}>{t('read')}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setOpen(true)}
            style={({ pressed }) => [s.link, { opacity: pressed ? 0.6 : 1 }]}
          >
            <Text style={[s.linkText, { color: c.accent }]}>{t('fullPolicy')}</Text>
            <Icon name="next" size={18} color={c.accent} />
          </Pressable>
        </View>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={t('reviewedPolicy')}
          accessibilityState={{ checked: reviewed }}
          onPress={() => setReviewed((value) => !value)}
          style={s.review}
        >
          <View
            style={[
              s.box,
              {
                borderColor: reviewed ? '#684add' : c.body,
                backgroundColor: reviewed ? '#684add' : 'transparent',
              },
            ]}
          >
            {reviewed && <Icon name="check" size={17} color="white" />}
          </View>
          <Text style={[s.reviewText, { color: c.ink }]}>{t('reviewedPolicy')}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !reviewed }}
          disabled={!reviewed}
          onPress={reviewed ? onAccept : undefined}
          style={({ pressed }) => [
            s.primary,
            { backgroundColor: !reviewed ? c.line : pressed ? '#4526ab' : '#583aca' },
          ]}
        >
          <Text style={[s.action, !reviewed && { color: c.body }]}>{t('accept')}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" style={s.hit} onPress={() => BackHandler.exitApp()}>
          <Text style={{ color: c.body, fontSize: 16, textAlign: 'center' }}>{t('exit')}</Text>
        </Pressable>
      </ScrollView>
      <PrivacyModal visible={open} onClose={() => setOpen(false)} />
    </SafeAreaView>
  )
}

export function PrivacyModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  const c = useColors()
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <SafeAreaProvider>
        <View style={s.overlay}>
          <Pressable accessible={false} onPress={onClose} style={StyleSheet.absoluteFill} />
          <SafeAreaView
            edges={['bottom', 'left', 'right']}
            style={[s.sheet, { backgroundColor: c.surface }]}
            accessibilityViewIsModal
          >
            <View style={[s.bar, { borderBottomColor: c.line }]}>
              <Text accessibilityRole="header" style={[s.title, { color: c.ink }]}>
                {t('privacy')}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('close')}
                style={s.hit}
                onPress={onClose}
              >
                <Icon name="close" size={24} color={c.ink} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={s.content}>
              <Text style={{ color: c.accent, fontWeight: '600' }}>
                Quill · Android · v{preferences.version}
              </Text>
              {sections.map(([title, body]) => (
                <View key={title} style={s.section}>
                  <Text accessibilityRole="header" style={[s.subtitle, { color: c.ink }]}>
                    {t(title)}
                  </Text>
                  <Text selectable style={[s.paragraph, { color: c.body }]}>
                    {t(body)}
                  </Text>
                </View>
              ))}
              <Text style={[s.subtitle, { marginTop: 24, color: c.ink }]}>{t('contact')}</Text>
              <Pressable
                accessibilityRole="link"
                style={{ minHeight: 48, justifyContent: 'center' }}
                onPress={() =>
                  Linking.openURL('mailto:' + mail).catch(() => Alert.alert(t('contact'), mail))
                }
              >
                <Text selectable style={{ color: c.accent, fontSize: 16, fontWeight: '600' }}>
                  {mail}
                </Text>
              </Pressable>
            </ScrollView>
          </SafeAreaView>
        </View>
      </SafeAreaProvider>
    </Modal>
  )
}

const s = StyleSheet.create({
  width: { width: '100%', maxWidth: 640, alignSelf: 'center' },
  page: { flexGrow: 1, paddingHorizontal: 22, paddingBottom: 12 },
  summary: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 24 },
  symbol: {
    width: 72,
    height: 72,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: {
    marginTop: 20,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.8,
    textAlign: 'center',
  },
  text: { fontSize: 16, lineHeight: 24, marginTop: 14, textAlign: 'center', maxWidth: 420 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 48, marginTop: 10 },
  linkText: { flexShrink: 1, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  review: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    gap: 12,
    paddingVertical: 10,
    marginBottom: 8,
  },
  reviewText: { flex: 1, fontSize: 15, lineHeight: 21, fontWeight: '500' },
  box: {
    width: 23,
    height: 23,
    borderWidth: 2,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    minHeight: 56,
    padding: 14,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  action: { color: 'white', fontSize: 17, fontWeight: '700', textAlign: 'center' },
  hit: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(5,6,18,0.55)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: 680,
    height: '85%',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    overflow: 'hidden',
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 22,
    paddingRight: 10,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { flex: 1, fontSize: 20, fontWeight: '700', letterSpacing: -0.4 },
  content: { padding: 22, paddingBottom: 32 },
  section: { marginTop: 22, gap: 6 },
  subtitle: { fontSize: 18, fontWeight: '700' },
  paragraph: { fontSize: 16, lineHeight: 24 },
})
