import { requireNativeModule } from 'expo'

type State = { active: boolean; selected: string; installed: string[]; files: string[] }
export const native = requireNativeModule<{
  status(): State
  settings(): void
  select(code: string): void
  install(id: string): Promise<boolean>
  remove(id: string): Promise<boolean>
  progress(): number
}>('Quill')
