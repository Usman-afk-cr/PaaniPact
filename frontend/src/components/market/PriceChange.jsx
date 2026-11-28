import { useTranslation } from 'react-i18next';
import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { percentChange } from '../../utils/format';

/** Shows ▲ +2.4% / ▼ −1.1% / – 0% with colour, for price trends. */
export function PriceChange({ current, previous }) {
  const { t } = useTranslation();
  const change = percentChange(current, previous);
  const direction = change > 0 ? 'up' : change < 0 ? 'down' : 'flat';
  const Icon = direction === 'up' ? TrendingUp : direction === 'down' ? TrendingDown : Minus;
  const label = t(`market.trend.${direction}`);

  return (
    <span className={`trend trend--${direction} ltr`} title={label}>
      <Icon size={15} aria-hidden="true" />
      {change > 0 ? '+' : ''}
      {change}%<span className="sr-only">{label}</span>
    </span>
  );
}
