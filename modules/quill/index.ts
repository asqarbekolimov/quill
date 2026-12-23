import { requireNativeModule } from 'expo'

type State = { active: boolean; selected: string; installed: string[]; files: string[] }
export const native = requireNativeModule<{
  preferences(): { locale: string; accepted: boolean; step: number; version: number }
  saveSetupStep(step: number): boolean
  setLocale(locale: string): void
  acceptPolicy(version: number): boolean
  languageNames(locale: string, codes: string[]): Record<string, string>
  status(): State
  openGuidedSettings(locale: string): void
  settings(): void
  select(code: string): void
  install(id: string): Promise<boolean>
  remove(id: string): Promise<boolean>
  progress(): number
}>('Quill')
