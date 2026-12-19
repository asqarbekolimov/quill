import { View, StyleSheet } from 'react-native'
import Svg, { Path, Defs, LinearGradient, Stop, Rect, Circle } from 'react-native-svg'

export function Signal() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox="0 0 340 174" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="sky" x1="0%" x2="100%" y1="0%" y2="80%">
            <Stop stopColor="#36288b" />
            <Stop offset="1" stopColor="#6752eb" />
          </LinearGradient>
          <LinearGradient id="silk" x1="0%" x2="100%">
            <Stop offset=".43" stopColor="#aa94ff" stopOpacity="0" />
            <Stop offset=".73" stopColor="#e6cbff" />
            <Stop offset="1" stopColor="#8deaff" />
          </LinearGradient>
        </Defs>
        <Rect width={340} height={174} fill="url(#sky)" />
        <Circle cx={335} cy={0} r={145} fill="#b4a9ff" opacity={0.08} />
        {Array.from({ length: 31 }, (_, i) => (
          <Path
            key={i}
            d={`M65 116 C150 ${190 - i * 2} 167 ${110 + i * 2} 210 ${115 + i * 0.6} S253 ${-34 + i * 5} 295 ${64 + i * 1.7} S333 ${150 - i * 3} 380 50`}
            fill="none"
            stroke="url(#silk)"
            strokeWidth={1}
            opacity={0.25 + i * 0.011}
          />
        ))}
      </Svg>
    </View>
  )
}
