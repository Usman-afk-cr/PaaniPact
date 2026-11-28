import { useTranslation } from 'react-i18next';
import { CATEGORY_BY_KEY, categoryColor, categoryShortKey } from './serviceCategories';
import { Badge } from '../ui';
import { formatDistance } from '../../utils/geo';

/** Scrollable list of providers, sorted by distance. Clicking an item selects it on the map. */
export function ProviderList({ providers, selectedId, onSelect }) {
  const { t } = useTranslation();
  return (
    <ul className="provider-list" aria-label={t('nearby.resultsLabel')}>
      {providers.map((p) => {
        const Icon = CATEGORY_BY_KEY[p.category]?.icon;
        const approximate = p.details?.approximateLocation;
        return (
          <li key={p.id}>
            <button type="button" className={`provider-item ${p.id === selectedId ? 'provider-item--active' : ''}`} onClick={() => onSelect(p.id)} aria-pressed={p.id === selectedId}>
              <span className="provider-item__icon" style={{ '--pin-color': categoryColor(p.category) }} aria-hidden="true">
                {Icon && <Icon size={16} />}
              </span>
              <span className="provider-item__body">
                <span className="provider-item__name">{p.name}</span>
                <span className="provider-item__meta">
                  {t(categoryShortKey(p.category))} · {approximate ? '~' : ''}
                  {formatDistance(p.distance)}
                </span>
              </span>
              <Badge value={p.availability} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
