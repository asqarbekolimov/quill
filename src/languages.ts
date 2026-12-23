import catalog from '../modules/quill/android/src/main/assets/catalog.json'

import { native } from '../modules/quill'
type Labels = Record<string, string>
type Pack = (typeof catalog.packs)[number]
const variants: Record<string, [string, string, string]> = {
  Latn: ['Lotin', 'Latin', 'Латиница'],
  Cyrl: ['Kirill', 'Cyrillic', 'Кириллица'],
  'Latin-Russian': ['Lotin + rus', 'Latin + Russian', 'Латиница + русский'],
  Hans: ['Soddalashtirilgan', 'Simplified', 'Упрощённое'],
  Hant: ['An’anaviy', 'Traditional', 'Традиционное'],
  Deva: ['Devanagari', 'Devanagari', 'Деванагари'],
  Hira: ['Hiragana', 'Hiragana', 'Хирагана'],
  Kana: ['Katakana', 'Katakana', 'Катакана'],
  Kurmanji: ['Kurmanji', 'Kurmanji', 'Курманджи'],
  Sorani: ['Sorani', 'Sorani', 'Сорани'],
  Levantine: ['Levant', 'Levantine', 'Левантийский'],
  Gulf: ['Fors ko‘rfazi', 'Gulf', 'Персидский залив'],
  Bokmål: ['Bokmål', 'Bokmål', 'Букмол'],
  Nynorsk: ['Nynorsk', 'Nynorsk', 'Нюнорск'],
}

export function languageNames(locale: string): Labels {
  const codes = [...new Set(catalog.packs.flatMap((p) => p.langs))]
  const bases = codes.map((code) => code.split(/[-_]/)[0])
  const names = native.languageNames(locale, [...new Set([...codes, ...bases])])
  const index = locale === 'uz' ? 0 : locale === 'ru' ? 2 : 1
  for (const code of codes) {
    const [base, suffix] = code.replace('_latn', '-Latn').split(/-(.*)/)
    if (!suffix) continue
    const variant = variants[suffix]?.[index] ?? names[code]?.match(/[(](.+)[)]$/)?.[1]
    if (variant) names[code] = names[base] + ' · ' + variant
  }
  for (const base of ['ar', 'hi', 'mr', 'sr', 'ja']) {
    names[base] += ' · ' + ['Asosiy', 'Default', 'Основной'][index]
  }
  return names
}

export function packName(p: Pack, names: Labels) {
  return [...new Set(p.langs.map((code) => names[code]?.split(' · ')[0] ?? code))].join(', ')
}

export function packDetail(p: Pack, names: Labels) {
  const options = p.langs.map((code) => names[code]?.split(' · ')[1]).filter(Boolean)
  return [p.mb + ' MB', ...new Set(options)].join('  ·  ')
}

export const packs = [...catalog.packs].sort(
  (a, b) => Number(b.id === 'uz.tzf') - Number(a.id === 'uz.tzf'),
)

function normalize(value: string) {
  return value.replaceAll(' · ', ' ').trim().toLowerCase().replace(/[‘’']/g, '')
}

export function findPacks(query: string, names: Labels) {
  const term = normalize(query)
  if (!term) return packs
  return packs.filter((pack) => {
    const languages = pack.langs.map((code) => code + ' ' + (names[code] ?? ''))
    return normalize([pack.name, packName(pack, names), ...languages].join(' ')).includes(term)
  })
}
