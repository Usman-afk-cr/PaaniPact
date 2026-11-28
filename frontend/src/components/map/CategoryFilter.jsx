import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';
import { SERVICE_CATEGORIES, categoryColor, categoryLabelKey } from './serviceCategories';

/** Multi-select list of service categories with colour markers and result counts. */
export function CategoryFilter({ selected, counts, onToggle, onSelectAll, onClear }) {
  const { t } = useTranslation();
  return (
    <div className="category-filter">
      <div className="row-between">
        <p className="panel-title">{t('nearby.categories')}</p>
        <div className="row" style={{ gap: 'var(--space-3)' }}>
          <button type="button" className="link-btn" onClick={onSelectAll}>
            {t('common.all')}
          </button>
          <button type="button" className="link-btn" onClick={onClear}>
            {t('common.none')}
          </button>
        </div>
      </div>
      <ul className="category-filter__list">
        {SERVICE_CATEGORIES.map(({ key, icon: Icon }) => {
          const active = selected.includes(key);
          return (
            <li key={key}>
              <button
                type="button"
                className={`category-option ${active ? 'category-option--active' : ''}`}
                style={{ '--pin-color': categoryColor(key) }}
                onClick={() => onToggle(key)}
                aria-pressed={active}
              >
                <span className="category-option__icon" aria-hidden="true">
                  <Icon size={15} />
                </span>
                <span className="category-option__label">{t(categoryLabelKey(key))}</span>
                <span className="category-option__count">{counts[key] ?? 0}</span>
                <span className="category-option__check" aria-hidden="true">
                  {active && <Check size={13} />}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
