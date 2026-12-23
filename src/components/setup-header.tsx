import { Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Icon } from './icon'

type Props = { step?: number; back?: () => void; disabled?: boolean; detail?: string }
export function SetupHeader({ step, back, disabled, detail }: Props) {
  const { t } = useTranslation()
  const dark = useColorScheme() === 'dark'
  const ink = dark ? '#f6f5ff' : '#17192a',
    accent = dark ? '#baaaff' : '#583aca'
  return (
    <View style={s.wrap}>
      <View style={s.top}>
        {back && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('back')}
            onPress={back}
            disabled={disabled}
            style={s.back}
          >
            <Icon name="back" color={ink} />
          </Pressable>
        )}
        <Text style={[s.brand, { color: ink }]}>Quill</Text>
        {step ? (
          <Text style={[s.count, { color: accent }]}>{step} / 5</Text>
        ) : (
          <Text style={{ color: ink }}>{detail}</Text>
        )}
      </View>
      {step && (
        <View style={s.track} accessible={false}>
          {[1, 2, 3, 4, 5].map((index) => (
            <View
              key={index}
              style={[
                s.segment,
                { backgroundColor: index <= step ? accent : dark ? '#313143' : '#dfdfef' },
              ]}
            />
          ))}
        </View>
      )}
    </View>
  )
}
const s = StyleSheet.create({
  wrap: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 22,
    paddingBottom: 10,
  },
  top: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 6 },
  back: { width: 48, height: 48, marginLeft: -12, alignItems: 'center', justifyContent: 'center' },
  brand: { fontSize: 24, fontWeight: '800', letterSpacing: -0.8, flex: 1 },
  count: { fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
  track: { flexDirection: 'row', gap: 6 },
  segment: { height: 4, borderRadius: 4, flex: 1 },
})
