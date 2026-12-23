import { SpeechLabel } from '../../components/speech-label'
import { useTranslation } from 'react-i18next'
import { localeNames, type Locale } from '../../i18n'
import { useState, useEffect, useMemo } from 'react'
import { StatusBar } from 'expo-status-bar'
import {
  Image,
  Alert,
  AppState,
  BackHandler,
  Keyboard,
  Modal,
  PermissionsAndroid as Permissions,
  Pressable,
  ScrollView,
  View,
  Text,
  TextInput,
  StyleSheet,
  Linking,
  useColorScheme,
} from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { Icon, type Glyph } from '../../components/icon'
import { Signal } from './signal'
import { native } from '../../../modules/quill'
import { packs, languageNames, packName, packDetail, findPacks } from '../../languages'

const audio = Permissions.PERMISSIONS.RECORD_AUDIO
export function Home({
  showPrivacy,
  showLanguage,
}: {
  showPrivacy: () => void
  showLanguage: () => void
}) {
  const { t, i18n } = useTranslation()
  const labels = useMemo(() => languageNames(i18n.language), [i18n.language])
  const lang = (code: string) => (code === 'auto' ? t('auto') : (labels[code] ?? code))
  const [state, setState] = useState(() => native.status())
  const [mic, setMic] = useState(false),
    [busy, setBusy] = useState(''),
    [percent, setPercent] = useState(0)
  const [query, search] = useState(''),
    [library, setLibrary] = useState(false)
  const dark = useColorScheme() === 'dark'
  const ready = mic && state.active && state.installed.length > 0
  const refresh = () => {
    setState(native.status())
    Permissions.check(audio).then(setMic)
  }
  useEffect(() => {
    refresh()
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') refresh()
    })
    return () => sub.remove()
  }, [])
  useEffect(() => {
    if (!busy) return
    const id = setInterval(() => setPercent(native.progress()), 350)
    return () => clearInterval(id)
  }, [busy])
  async function install(id: string) {
    setPercent(0)
    setBusy(id)
    try {
      await native.install(id)
    } catch {
      Alert.alert(t('downloadFailed'), t('retry'))
    } finally {
      setBusy('')
      refresh()
    }
  }
  const permission = async () => {
    const r = await Permissions.request(audio)
    if (r === 'never_ask_again') await Linking.openSettings()
    refresh()
  }
  function access() {
    Alert.alert(t('accessTitle'), t('accessBody'), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('agree'), onPress: () => native.openGuidedSettings(i18n.language) },
    ])
  }

  const [picker, setPicker] = useState(false)
  const [focused, setFocused] = useState(false)
  const [draft, write] = useState('')
  const insets = useSafeAreaInsets()
  const bg = dark ? '#101117' : '#f4f5fb',
    card = dark ? '#1c1e29' : 'white',
    ink = dark ? '#f6f5ff' : '#17192a'
  const muted = dark ? '#aeb1c5' : '#595e75',
    line = dark ? '#323442' : '#e4e5ee'
  const tint = dark ? '#312e50' : '#eeebff',
    accent = dark ? '#bdb3ff' : '#5640c5',
    ok = dark ? '#80e3c5' : '#007457'
  useEffect(() => {
    if (!library) return
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      setLibrary(false)
      return true
    })
    return () => back.remove()
  }, [library])
  function openLibrary(value: boolean) {
    Keyboard.dismiss()
    setPicker(false)
    search('')
    setLibrary(value)
  }
  function row(
    icon: Glyph,
    title: string,
    detail: string,
    action: string,
    press: () => void,
    active = false,
    disabled = false,
  ) {
    return (
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPress={press}
        android_ripple={{ color: line }}
        style={s.row}
      >
        <View style={[s.tile, { backgroundColor: tint }]}>
          <Icon name={icon} color={accent} size={20} />
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={[s.bold, { color: ink }]}>{title}</Text>
          {detail !== '' && <Text style={{ color: muted, fontSize: 14 }}>{detail}</Text>}
        </View>
        {active && <Icon name="check" color={ok} size={16} />}
        <Text
          style={{ color: active ? ok : accent, fontWeight: '600', fontSize: 14, flexShrink: 1 }}
        >
          {action}
        </Text>
        {!library && <Icon name="next" color={muted} size={16} />}
      </Pressable>
    )
  }
  const matches = library ? findPacks(query, labels) : []
  const separator = <View style={{ height: 1, backgroundColor: line, marginLeft: 62 }} />
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: bg }}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <View style={[s.header, { backgroundColor: bg }]}>
        {library ? (
          <Pressable
            accessibilityLabel={t('back')}
            accessibilityRole="button"
            style={s.touch}
            onPress={() => openLibrary(false)}
          >
            <Icon name="back" color={ink} />
          </Pressable>
        ) : (
          <Image
            source={require('../../../quill-icon.png')}
            accessible={false}
            style={{ width: 42, height: 42, borderRadius: 14 }}
          />
        )}
        <Text
          accessibilityRole="header"
          style={{
            fontSize: library ? 23 : 29,
            flex: 1,
            fontWeight: '800',
            color: ink,
            letterSpacing: -1,
          }}
        >
          {library ? t('packs') : 'Quill'}
        </Text>
        {!library && (
          <Pressable accessibilityRole="button" onPress={() => openLibrary(true)} style={s.touch}>
            <Icon name="globe" color={accent} size={19} />
            <Text style={[s.bold, { color: accent }]}>{t('languages')}</Text>
          </Pressable>
        )}
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.page}>
        {!library ? (
          <>
            <View style={s.hero}>
              <Signal />
              <View style={s.inline}>
                <View
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: 6,
                    backgroundColor: ready ? '#74f6c5' : '#ffcf86',
                  }}
                />
                <Text style={{ color: '#f4f1ff', fontWeight: '600', fontSize: 14 }}>
                  {ready
                    ? t('ready')
                    : !mic
                      ? t('needMic')
                      : !state.active
                        ? t('needBubble')
                        : t('needPack')}
                </Text>
              </View>
              <Text style={{ color: '#dddafa', fontSize: 14, marginTop: 23 }}>{t('speech')}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('selectSpeech')}
                onPress={() => (state.installed.length ? setPicker(true) : openLibrary(true))}
                style={[s.inline, { minHeight: 48, alignSelf: 'flex-start', maxWidth: '85%' }]}
              >
                <Text
                  style={{
                    color: 'white',
                    fontSize: 24,
                    fontWeight: '700',
                    letterSpacing: -0.7,
                    flexShrink: 1,
                  }}
                >
                  {state.installed.length ? lang(state.selected) : t('choose')}
                </Text>
                <Icon name="down" color="white" />
              </Pressable>
            </View>
            <View style={s.section}>
              <Text style={[s.title, { color: ink }]}>{t('tryIt')}</Text>
              {draft.length > 0 && (
                <Pressable accessibilityRole="button" style={s.touch} onPress={() => write('')}>
                  <Text style={{ color: accent }}>{t('clear')}</Text>
                </Pressable>
              )}
            </View>
            <View
              style={[
                s.panel,
                { backgroundColor: card, borderWidth: 1.5, borderColor: focused ? accent : line },
              ]}
            >
              <TextInput
                multiline
                accessibilityLabel={t('test')}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                value={draft}
                onChangeText={write}
                selectionColor={accent}
                placeholderTextColor={muted}
                style={[s.input, { minHeight: 94, textAlignVertical: 'top', color: ink }]}
                placeholder={t('hint')}
              />
              <View style={[s.inline, { paddingHorizontal: 16, paddingBottom: 14 }]}>
                <Icon name="lock" size={15} color={muted} />
                <Text style={{ color: muted, fontSize: 13, flexShrink: 1 }}>{t('local')}</Text>
              </View>
            </View>
            <View style={s.section}>
              <Text style={[s.title, { color: ink }]}>{t('settings')}</Text>
            </View>
            <View style={[s.panel, { backgroundColor: card }]}>
              {row(
                'mic',
                t('mic'),
                t('record'),
                mic ? t('allowed') : t('allow'),
                () => (mic ? Linking.openSettings() : permission()),
                mic,
              )}
              {separator}
              {row(
                'bubble',
                t('bubble'),
                t('appears'),
                state.active ? t('enabled') : t('enable'),
                () => (state.active ? native.settings() : access()),
                state.active,
              )}
              {separator}
              {row(
                'download',
                t('packs'),
                t('offline'),
                busy
                  ? percent + '%'
                  : packs.filter((p) => state.files.includes(p.id)).length.toString(),
                () => openLibrary(true),
              )}
              {separator}
              {row(
                'globe',
                t('appLanguage'),
                '',
                localeNames[i18n.language as Locale],
                showLanguage,
              )}
              {separator}
              {row('lock', t('privacy'), '', '', showPrivacy)}
            </View>
          </>
        ) : (
          <>
            <View
              style={[s.inline, { backgroundColor: card, borderRadius: 16, paddingHorizontal: 16 }]}
            >
              <Icon name="search" color={muted} />
              <TextInput
                accessibilityLabel={t('search')}
                style={{ color: ink, flex: 1, minHeight: 54, fontSize: 16 }}
                value={query}
                onChangeText={search}
                placeholderTextColor={muted}
                placeholder={t('query')}
              />
            </View>
            <Text style={{ color: muted, lineHeight: 21, marginVertical: 16, fontSize: 14 }}>
              {t('details')}
            </Text>
            {matches.length === 0 && <Text style={[s.bold, { color: ink }]}>{t('empty')}</Text>}
            <View style={[s.panel, { backgroundColor: card }]}>
              {matches.map((p, i) => {
                const has = state.files.includes(p.id)
                return (
                  <View key={p.id}>
                    {i > 0 && separator}
                    {row(
                      has ? 'check' : 'download',
                      packName(p, labels),
                      packDetail(p, labels),
                      busy === p.id ? percent + '%' : has ? t('remove') : t('download'),
                      () =>
                        has
                          ? Alert.alert(t('confirm'), packName(p, labels), [
                              { text: t('cancel') },
                              {
                                text: t('remove'),
                                onPress: () =>
                                  native
                                    .remove(p.id)
                                    .then(refresh)
                                    .catch(() => Alert.alert(t('error'))),
                              },
                            ])
                          : install(p.id),
                      false,
                      !!busy,
                    )}
                  </View>
                )
              })}
            </View>
          </>
        )}
      </ScrollView>
      <Modal
        visible={picker}
        transparent
        animationType="slide"
        onRequestClose={() => setPicker(false)}
      >
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Pressable
            accessibilityLabel={t('close')}
            style={[StyleSheet.absoluteFill, { backgroundColor: '#03041688' }]}
            onPress={() => setPicker(false)}
          />
          <View
            style={{
              maxHeight: '82%',
              backgroundColor: card,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              padding: 20,
              paddingBottom: insets.bottom + 12,
            }}
          >
            <View style={s.inline}>
              <Text style={[s.title, { color: ink, flex: 1 }]}>{t('speech')}</Text>
              <Pressable
                accessibilityLabel={t('close')}
                style={s.touch}
                onPress={() => setPicker(false)}
              >
                <Icon name="close" color={ink} />
              </Pressable>
            </View>
            <ScrollView>
              {['auto', ...state.installed].map((code) => (
                <Pressable
                  key={code}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: state.selected === code }}
                  onPress={() => {
                    native.select(code)
                    refresh()
                    setPicker(false)
                  }}
                  style={[
                    s.row,
                    { backgroundColor: state.selected === code ? tint : card, borderRadius: 15 },
                  ]}
                >
                  <SpeechLabel label={lang(code)} color={ink} />
                  {state.selected === code && <Icon name="check" color={accent} />}
                </Pressable>
              ))}
            </ScrollView>
            <Pressable style={s.touch} onPress={() => openLibrary(true)}>
              <Icon name="download" color={accent} size={18} />
              <Text style={[s.bold, { color: accent }]}>{t('add')}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}
const s = StyleSheet.create({
  page: {
    paddingHorizontal: 20,
    paddingBottom: 28,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  touch: {
    minWidth: 48,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  title: { fontSize: 20, fontWeight: '700', letterSpacing: -0.5 },
  bold: { fontSize: 16, fontWeight: '600' },
  hero: {
    borderRadius: 26,
    padding: 21,
    minHeight: 156,
    overflow: 'hidden',
    backgroundColor: '#39268b',
  },
  section: {
    minHeight: 56,
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  panel: { borderRadius: 21, overflow: 'hidden' },
  row: {
    minHeight: 64,
    paddingHorizontal: 14,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tile: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  input: { padding: 16, fontSize: 16, lineHeight: 23 },
})
