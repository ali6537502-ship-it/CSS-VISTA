import { createContext } from 'react'

export type SectionTheme = 'course' | 'practice' | 'library' | 'guidance' | 'information'
export const SectionThemeContext = createContext<SectionTheme>('course')
