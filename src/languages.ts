import catalog from '../modules/quill/android/src/main/assets/catalog.json'

const names: Record<string, string> = {
  'uz-Latn': 'O‘zbek • Lotin',
  'uz-Cyrl': 'Ўзбек • Кирилл',
  'uz-Latin-Russian': 'O‘zbek • Aralash',
  en: 'English',
  ru: 'Русский',
  uk: 'Українська',
}
export const packs = [...catalog.packs].sort(
  (a, b) => Number(b.id === 'uz.tzf') - Number(a.id === 'uz.tzf'),
)
export const lang = (id: string) => (id === 'auto' ? 'Avtomatik' : (names[id] ?? id))

function normalize(value: string) {
  return value.trim().toLowerCase().replace(/[‘’']/g, '')
}

export function findPacks(query: string) {
  const term = normalize(query)
  if (!term) return packs
  return packs.filter((pack) => {
    const languages = pack.langs.map((code) => code + ' ' + (names[code] ?? ''))
    return normalize([pack.name, ...languages].join(' ')).includes(term)
  })
}
