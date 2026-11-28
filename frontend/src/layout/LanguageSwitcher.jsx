import { useTranslation } from 'react-i18next';
import { Languages } from 'lucide-react';
import { LANGUAGES } from '../i18n';

/**
 * Toggles between Urdu and English. The whole layout flips direction (RTL/LTR) and the
 * choice is remembered on this device.
 * `variant="button"` shows a compact button for the top bar; `variant="segmented"` shows both options.
 */
export function LanguageSwitcher({ variant = 'button', className = '' }) {
  const { t, i18n } = useTranslation();
  const current = i18n.language;

  if (variant === 'segmented') {
    return (
      <div className={`segmented ${className}`} role="radiogroup" aria-label={t('settings.language')}>
        {LANGUAGES.map((lang) => (
          <button
            key={lang.code}
            type="button"
            role="radio"
            aria-checked={current === lang.code}
            lang={lang.code}
            className={`segmented__option ${current === lang.code ? 'segmented__option--active' : ''}`}
            onClick={() => i18n.changeLanguage(lang.code)}
          >
            {lang.label}
          </button>
        ))}
      </div>
    );
  }

  const next = LANGUAGES.find((l) => l.code !== current) ?? LANGUAGES[0];
  return (
    <button
      type="button"
      className={`lang-btn ${className}`}
      onClick={() => i18n.changeLanguage(next.code)}
      aria-label={t('layout.switchLanguage', { language: next.label })}
      title={t('layout.switchLanguage', { language: next.label })}
    >
      <Languages size={17} aria-hidden="true" />
      <span lang={next.code}>{next.label}</span>
    </button>
  );
}
