import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { native } from '../../modules/quill'
import uz from './uz.json'
import en from './en.json'
import ru from './ru.json'

export const localeNames = { uz: 'O‘zbek', en: 'English', ru: 'Русский' }
export type Locale = keyof typeof localeNames
export const preferences = native.preferences()
void i18n.use(initReactI18next).init({
  resources: { uz: { translation: uz }, en: { translation: en }, ru: { translation: ru } },
  lng: preferences.locale,
  fallbackLng: 'uz',
  initAsync: false,
  interpolation: { escapeValue: false },
})
export function setLanguage(code: Locale) {
  native.setLocale(code)
  void i18n.changeLanguage(code)
}
