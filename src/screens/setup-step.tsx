import { SpeechLabel } from '../components/speech-label'
import { SetupHeader } from '../components/setup-header'
import { useEffect, useMemo, useState, useRef } from 'react'
import {
  Alert,
  AppState,
  BackHandler,
  Linking,
  PermissionsAndroid as Permissions,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { useTranslation } from 'react-i18next'
import { Icon } from '../components/icon'
import { native } from '../../modules/quill'
import { packs, languageNames, packName } from '../languages'

const audio = Permissions.PERMISSIONS.RECORD_AUDIO
const allCodes = [...new Set(packs.flatMap((pack) => pack.langs))]
const normalize = (value: string) => value.replaceAll(' · ', ' ').toLowerCase().replace(/[‘’']/g, '').trim()
type Props = { step: number; onBack: () => void; onNext: () => void }

export function SetupStep({ step, onBack, onNext }: Props) {
  const { t, i18n } = useTranslation()
  const mic = step === 2,
    model = step === 4
  const dark = useColorScheme() === 'dark'
  const bg = dark ? '#101117' : '#f5f5fc',
    card = dark ? '#1c1e29' : 'white',
    ink = dark ? '#f6f5ff' : '#17192a',
    body = dark ? '#c4c5d7' : '#50516a',
    accent = dark ? '#c0b7ff' : '#5035bf'
  const [status, setStatus] = useState(() => native.status())
  const [granted, setGranted] = useState(false)
  const [settings, setSettings] = useState(false)
  const [busy, setBusy] = useState(false)
  const waitingForAccess = useRef(false)
  const pending = useRef(false)
  const [progress, setProgress] = useState(0)
  const [query, setQuery] = useState('')
  const [choosing, setChoosing] = useState(false)
  const labels = useMemo(() => (model ? languageNames(i18n.language) : {}), [model, i18n.language])
  const suggested = i18n.language === 'uz' ? 'uz-Latn' : i18n.language
  const [code, setCode] = useState(() =>
    status.installed.includes(status.selected)
      ? status.selected
      : status.installed.length && !status.installed.includes(suggested)
        ? status.installed[0]
        : suggested,
  )
  const filtered = choosing
    ? allCodes.filter((item) => normalize(item + ' ' + labels[item]).includes(normalize(query)))
    : []
  const pack =
    packs.find((p) => p.langs.includes(code) && status.files.includes(p.id)) ??
    packs.find((p) => p.langs.includes(code)) ??
    packs[0]
  const installed = status.files.includes(pack.id)
  const ready = mic ? granted : status.active
  useEffect(() => {
    function refresh() {
      const current = native.status()
      setStatus(current)
      if (step === 3 && waitingForAccess.current && current.active) {
        waitingForAccess.current = false
        onNext()
      }
      if (mic) void Permissions.check(audio).then(setGranted)
    }
    refresh()
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh()
    })
    return () => sub.remove()
  }, [mic, step, onNext])
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!pending.current) {
        if (choosing) {
          setChoosing(false)
          setQuery('')
        } else onBack()
      }
      return true
    })
    return () => sub.remove()
  }, [onBack, choosing])
  useEffect(() => {
    if (!busy || !model) return
    const id = setInterval(() => setProgress(native.progress()), 350)
    return () => clearInterval(id)
  }, [busy, model])
  async function proceed() {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    try {
      if (model) {
        if (!installed) {
          setProgress(0)
          await native.install(pack.id)
        }
        native.select(code)
        onNext()
      } else if (ready) onNext()
      else if (!mic) {
        waitingForAccess.current = true
        native.openGuidedSettings(i18n.language)
      } else if (settings) await Linking.openSettings()
      else {
        const result = await Permissions.request(audio)
        if (result === Permissions.RESULTS.GRANTED) onNext()
        else setSettings(result === Permissions.RESULTS.NEVER_ASK_AGAIN)
      }
    } catch {
      setStatus(native.status())
      if (model) Alert.alert(t('downloadFailed'), t('retry'))
      else Alert.alert(t('error'))
    } finally {
      pending.current = false
      setBusy(false)
    }
  }
  const action = model
    ? busy
      ? t('progressLabel') + ' · ' + progress + '%'
      : t(installed ? 'finishSetup' : 'installFinish')
    : t(ready ? 'nextStep' : mic ? (settings ? 'openSettings' : 'allow') : 'openAccess')
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: bg }}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <SetupHeader
        step={step + 1}
        disabled={busy}
        back={() => {
          if (choosing) {
            setChoosing(false)
            setQuery('')
          } else onBack()
        }}
      />
      <ScrollView
        key={choosing ? 'picker' : 'step'}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={s.page}
      >
        <View style={s.symbol}>
          <Icon name={model ? 'globe' : mic ? 'mic' : 'bubble'} color="white" size={32} />
        </View>
        <Text accessibilityRole="header" style={[s.heading, { color: ink }]}>
          {t(model ? 'modelTitle' : mic ? 'needMic' : 'accessTitle')}
        </Text>
        <Text style={[s.copy, { color: body }]}>
          {t(model ? 'modelInfo' : mic ? 'micPurpose' : 'accessBody')}
        </Text>
        {model && choosing ? (
          <>
            <TextInput
              autoFocus
              value={query}
              onChangeText={setQuery}
              placeholder={t('query')}
              accessibilityLabel={t('search')}
              placeholderTextColor={body}
              style={[s.input, { color: ink, backgroundColor: card }]}
            />
            <View accessibilityRole="radiogroup" style={[s.card, { backgroundColor: card }]}>
              {filtered.map((item) => (
                <Pressable
                  key={item}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: item === code }}
                  onPress={() => {
                    setCode(item)
                    setChoosing(false)
                    setQuery('')
                  }}
                  style={s.row}
                >
                  <SpeechLabel label={labels[item] ?? item} color={item === code ? accent : ink} />
                  {item === code && <Icon name="check" color={accent} />}
                </Pressable>
              ))}
              {!filtered.length && <Text style={[s.copy, { color: body }]}>{t('empty')}</Text>}
            </View>
          </>
        ) : (
          <>
            <View style={[s.card, { backgroundColor: card }]}>
              {model ? (
                <>
                  <Text style={{ color: body }}>
                    {t(code === suggested ? 'suggestion' : 'speech')}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    disabled={busy}
                    accessibilityLabel={t('changeSpeech') + ' ' + labels[code]}
                    onPress={() => setChoosing(true)}
                    style={[
                      s.row,
                      {
                        marginTop: 8,
                        paddingHorizontal: 12,
                        borderRadius: 12,
                        backgroundColor: dark ? '#2a2746' : '#f1edff',
                      },
                    ]}
                  >
                    <SpeechLabel label={labels[code] ?? code} color={accent} />
                    <Icon name="down" color={accent} />
                  </Pressable>
                  <Text style={{ color: body, marginTop: 12 }}>{t('modelPack')}</Text>
                  <Text style={[s.copy, { color: ink, fontWeight: '600' }]}>
                    {packName(pack, labels)}
                  </Text>
                  <Text style={[s.copy, { color: accent }]}>
                    TinyASR · {pack.mb} MB{installed ? ' · ' + t('installed') : ''}
                  </Text>
                  {busy && (
                    <View
                      accessibilityRole="progressbar"
                      accessibilityValue={{ min: 0, max: 100, now: progress }}
                      style={{
                        marginTop: 16,
                        height: 6,
                        borderRadius: 4,
                        backgroundColor: dark ? '#403864' : '#e4defa',
                        overflow: 'hidden',
                        flexDirection: 'row',
                      }}
                    >
                      <View style={{ flex: progress, backgroundColor: accent }} />
                      <View style={{ flex: 100 - progress }} />
                    </View>
                  )}
                </>
              ) : (
                <>
                  <View style={s.row}>
                    <Icon name={ready ? 'check' : mic ? 'lock' : 'bubble'} color={accent} />
                    <Text style={[s.name, { color: ink }]}>
                      {t(ready ? (mic ? 'allowed' : 'enabled') : mic ? 'local' : 'bubble')}
                    </Text>
                  </View>
                  <Text style={[s.copy, { color: body }]}>
                    {t(mic ? 'voiceBody' : 'accessPath')}
                  </Text>
                </>
              )}
            </View>
            <View style={{ flex: 1, minHeight: 20 }} />
            {((model && !installed) || (!model && !ready)) && (
              <Text style={[s.note, { color: body }]}>{t(model ? 'modelLater' : 'laterInfo')}</Text>
            )}
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={proceed}
              style={s.primary}
            >
              <Text
                accessibilityLiveRegion="polite"
                style={{ fontSize: 17, fontWeight: '700', color: 'white', textAlign: 'center' }}
              >
                {action}
              </Text>
            </Pressable>
            {(model || !ready) && (
              <Pressable accessibilityRole="button" disabled={busy} onPress={onNext} style={s.hit}>
                <Text style={{ color: accent, fontSize: 16 }}>{t('later')}</Text>
              </Pressable>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}
const s = StyleSheet.create({
  page: {
    flexGrow: 1,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingBottom: 22,
  },
  hit: { minHeight: 48, minWidth: 48, alignItems: 'center', justifyContent: 'center' },
  symbol: {
    height: 68,
    width: 68,
    borderRadius: 22,
    backgroundColor: '#583aca',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  heading: { fontSize: 29, lineHeight: 36, fontWeight: '800', letterSpacing: -0.8, marginTop: 20 },
  copy: { fontSize: 16, lineHeight: 24, marginTop: 10 },
  note: { fontSize: 14, lineHeight: 20, textAlign: 'center', marginBottom: 12 },
  card: { borderRadius: 22, padding: 18, marginTop: 20 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: 10 },
  name: { fontSize: 18, fontWeight: '700', flex: 1 },
  input: { fontSize: 16, minHeight: 54, marginTop: 20, paddingHorizontal: 16, borderRadius: 16 },
  primary: {
    backgroundColor: '#583aca',
    borderRadius: 17,
    padding: 15,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
    marginBottom: 8,
  },
})
