import { LanguageScreen } from './src/screens/language'
import { useState, useEffect } from 'react'
import { Alert, Modal, BackHandler } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { native } from './modules/quill'
import { preferences } from './src/i18n'
import { Home } from './src/screens/home'
import { PrivacyScreen, PrivacyModal } from './src/screens/privacy'
import { SetupStep } from './src/screens/setup-step'

export default function App() {
  const { t } = useTranslation()
  const [step, setStep] = useState(() => native.preferences().step)
  const [panel, setPanel] = useState<'language' | 'policy' | null>(null)
  const close = () => setPanel(null)
  function go(next: number) {
    if (next >= 2 && !native.saveSetupStep(next)) return Alert.alert(t('error'))
    setStep(next)
  }
  useEffect(() => {
    if (step !== 1) return
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      go(0)
      return true
    })
    return () => back.remove()
  }, [step])
  function accept() {
    if (native.acceptPolicy(preferences.version)) setStep(native.preferences().step)
    else Alert.alert(t('error'))
  }
  return (
    <SafeAreaProvider>
      {step === 5 ? (
        <>
          <Home showPrivacy={() => setPanel('policy')} showLanguage={() => setPanel('language')} />
          <Modal visible={panel === 'language'} animationType="slide" onRequestClose={close}>
            <SafeAreaProvider>
              <LanguageScreen welcome={false} onClose={close} />
            </SafeAreaProvider>
          </Modal>
          <PrivacyModal visible={panel === 'policy'} onClose={close} />
        </>
      ) : step === 0 ? (
        <LanguageScreen welcome onClose={() => go(1)} />
      ) : step === 1 ? (
        <PrivacyScreen key="policy" onAccept={accept} onClose={() => go(0)} />
      ) : (
        <SetupStep key={step} step={step} onBack={() => go(step - 1)} onNext={() => go(step + 1)} />
      )}
    </SafeAreaProvider>
  )
}
