import Svg, { Path } from 'react-native-svg'

const paths = {
  mic: 'M9 5a3 3 0 1 1 6 0v7a3 3 0 1 1-6 0zM5 11v1a7 7 0 0 0 14 0v-1M12 19v3',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
  bubble: 'M12 22a10 10 0 1 1 10-10M16 13l7 3-4 2-2 4-3-9z',
  check: 'M4 12l5 5L20 6',
  next: 'M9 6l6 6-6 6',
  down: 'M6 9l6 6 6-6',
  back: 'M20 12H4m7-7-7 7 7 7',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  close: 'M6 6l12 12M18 6 6 18',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4M12 15v2',
}
export type Glyph = keyof typeof paths
export function Icon({ name, color, size = 22 }: { name: Glyph; color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={paths[name]}
        fill="none"
        stroke={color}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.85}
      />
    </Svg>
  )
}
