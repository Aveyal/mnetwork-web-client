import { createI18n } from 'vue-i18n'

import en from '@/locale/en.json'
import es from '@/locale/es-es.json'

const messages = { en, es }
const browserLanguages = navigator.languages.map((lang) => lang.split('-')[0])
const detectedLanguage = browserLanguages.find((lang) => messages[lang]) || 'en'
const savedLanguage = localStorage.getItem('language')
const initialLanguage = savedLanguage || detectedLanguage

const i18n = createI18n({
  legacy: false,
  locale: initialLanguage,
  fallbackLocale: 'en',
  messages,
})

export default i18n
