import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import ur from '../locales/ur/translation.json';
import en from '../locales/en/translation.json';

/**
 * Translation setup (i18next + react-i18next).
 *
 * - Urdu ("ur") is the default language; English ("en") is available from the language switcher.
 * - All texts live in src/locales/<lang>/translation.json – no automatic/online translation.
 * - The chosen language is saved in localStorage and applied to <html lang dir> so the whole
 *   layout flips to right-to-left (RTL) for Urdu.
 *
 * Later, backend content can be translated with Azure Translator; interface texts stay here.
 */

export const LANGUAGES = [
  { code: 'ur', label: 'اردو', dir: 'rtl', locale: 'ur-PK-u-nu-latn' },
  { code: 'en', label: 'English', dir: 'ltr', locale: 'en-GB' },
];

const STORAGE_KEY = 'paanipact-lang';
const DEFAULT_LANGUAGE = 'ur';

function savedLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return LANGUAGES.some((l) => l.code === saved) ? saved : DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

function applyToDocument(code) {
  const lang = LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
  document.documentElement.lang = lang.code;
  document.documentElement.dir = lang.dir;
  try {
    localStorage.setItem(STORAGE_KEY, lang.code);
  } catch {
    /* ignore */
  }
}

i18n.use(initReactI18next).init({
  resources: { ur: { translation: ur }, en: { translation: en } },
  lng: savedLanguage(),
  fallbackLng: 'en',
  nsSeparator: false, // allow ":" inside texts/keys
  interpolation: { escapeValue: false }, // React already escapes output
  returnNull: false,
  // During development, warn about any key missing from the translation files.
  saveMissing: import.meta.env.DEV,
  missingKeyHandler: (lngs, ns, key) => console.warn(`[i18n] Missing translation key: "${key}" (${lngs.join(',')})`),
});

applyToDocument(i18n.language);
i18n.on('languageChanged', applyToDocument);

/** Intl locale for dates & numbers in the current language (always Western digits). */
export const currentLocale = () => (LANGUAGES.find((l) => l.code === i18n.language) ?? LANGUAGES[0]).locale;

export const isRtl = () => i18n.dir(i18n.language) === 'rtl';

export default i18n;
