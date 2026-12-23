import { Text, View, useColorScheme } from 'react-native'

export function SpeechLabel({ label, color }: { label: string; color: string }) {
  const [name, variant] = label.split(' · ')
  const dark = useColorScheme() === 'dark'
  return (
    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, paddingVertical: 6 }}>
      <Text style={{ color, fontSize: 17, fontWeight: '600', flexShrink: 1 }}>{name}</Text>
      {variant && (
        <Text style={{
          color: dark ? '#e1dbff' : '#4830a1',
          backgroundColor: dark ? '#413866' : '#e4defe',
          fontSize: 14, fontWeight: '600', borderRadius: 8,
          paddingHorizontal: 9, paddingVertical: 4, flexShrink: 1,
        }}>{variant}</Text>
      )}
    </View>
  )
}
