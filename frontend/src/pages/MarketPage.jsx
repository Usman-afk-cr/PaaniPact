import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowDown, ArrowUp, ArrowUpDown, BarChart3, Store, TrendingDown, TrendingUp } from 'lucide-react';
import { Badge, Card, DataState, EmptyState, FilterChips, LoadingBlock, MockDataNotice, PageHeader, SearchInput, SelectInput, Skeleton, StatCard } from '../components/ui';
import { PriceChange } from '../components/market/PriceChange';
import { PriceTrendChart } from '../components/charts/PriceTrendChart';
import { MarketComparisonChart } from '../components/charts/MarketComparisonChart';
import { marketService } from '../api/marketService';
import { useAsync } from '../hooks/useAsync';
import { formatDate, formatPKR, percentChange, tv } from '../utils/format';

const COLUMNS = [
  { key: 'crop', labelKey: 'market.crop' },
  { key: 'market', labelKey: 'market.market' },
  { key: 'currentPrice', labelKey: 'market.currentPrice', numeric: true },
  { key: 'previousPrice', labelKey: 'market.previousPrice', numeric: true },
  { key: 'change', labelKey: 'market.change', numeric: true },
  { key: 'updatedAt', labelKey: 'market.updated' },
];

export default function MarketPage() {
  const { t } = useTranslation();
  const prices = useAsync(() => marketService.getPrices(), []);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [market, setMarket] = useState('');
  const [sort, setSort] = useState({ key: 'crop', dir: 'asc' });
  const [selectedCrop, setSelectedCrop] = useState('Wheat');

  const history = useAsync(() => marketService.getPriceHistory(selectedCrop), [selectedCrop]);

  const rows = useMemo(() => (prices.data ?? []).map((p) => ({ ...p, change: percentChange(p.currentPrice, p.previousPrice) })), [prices.data]);
  const categories = useMemo(() => [...new Set(rows.map((r) => r.category))], [rows]);
  const markets = useMemo(() => [...new Set(rows.map((r) => r.market))], [rows]);
  const crops = useMemo(() => [...new Set(rows.map((r) => r.crop))], [rows]);

  useEffect(() => {
    if (crops.length && !crops.includes(selectedCrop)) setSelectedCrop(crops[0]);
  }, [crops, selectedCrop]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = rows
      .filter((r) => !q || `${r.crop} ${tv(r.crop)} ${r.market} ${tv(r.market)}`.toLowerCase().includes(q))
      .filter((r) => !category || r.category === category)
      .filter((r) => !market || r.market === market);
    const dir = sort.dir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      const av = a[sort.key];
      const bv = b[sort.key];
      return (typeof av === 'number' ? av - bv : String(av).localeCompare(String(bv))) * dir;
    });
  }, [rows, search, category, market, sort]);

  const comparisonRows = rows.filter((r) => r.crop === selectedCrop);
  const bestMarket = comparisonRows.reduce((best, r) => (!best || r.currentPrice > best.currentPrice ? r : best), null);

  const highlights = useMemo(() => {
    if (!rows.length) return null;
    const byChange = [...rows].sort((a, b) => b.change - a.change);
    const avg = rows.reduce((sum, r) => sum + r.change, 0) / rows.length;
    return { gainer: byChange[0], loser: byChange[byChange.length - 1], avg: Math.round(avg * 10) / 10 };
  }, [rows]);

  const toggleSort = (key) =>
    setSort((prev) => (prev.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: COLUMNS.find((c) => c.key === key)?.numeric ? 'desc' : 'asc' }));

  const sortIcon = (column) => {
    if (sort.key !== column) return <ArrowUpDown size={12} aria-hidden="true" />;
    return sort.dir === 'asc' ? <ArrowUp size={12} aria-hidden="true" /> : <ArrowDown size={12} aria-hidden="true" />;
  };

  return (
    <div className="page">
      <PageHeader title={t('nav.market')} description={t('market.description')} actions={<MockDataNotice>{t('market.notLive')}</MockDataNotice>} />

      <section className="grid grid-3">
        {prices.loading || !highlights ? (
          Array.from({ length: 3 }, (_, i) => <Skeleton key={i} height={92} radius={14} />)
        ) : (
          <>
            <StatCard
              icon={TrendingUp}
              label={t('market.topGainer')}
              value={tv(highlights.gainer.crop)}
              hint={t('market.moveHint', { market: tv(highlights.gainer.market), change: `+${highlights.gainer.change}%`, price: formatPKR(highlights.gainer.currentPrice) })}
              tone="green"
            />
            <StatCard
              icon={TrendingDown}
              label={t('market.biggestDrop')}
              value={tv(highlights.loser.crop)}
              hint={t('market.moveHint', { market: tv(highlights.loser.market), change: `${highlights.loser.change}%`, price: formatPKR(highlights.loser.currentPrice) })}
              tone="red"
            />
            <StatCard
              icon={BarChart3}
              label={t('market.averageChange')}
              value={`${highlights.avg > 0 ? '+' : ''}${highlights.avg}%`}
              hint={t('market.averageHint', { count: rows.length, markets: markets.length })}
              tone="yellow"
            />
          </>
        )}
      </section>

      <section className="grid grid-2">
        <Card
          title={t('market.comparison')}
          subtitle={bestMarket ? t('market.bestPrice', { crop: tv(selectedCrop), market: tv(bestMarket.market), price: formatPKR(bestMarket.currentPrice) }) : t('market.comparisonHint')}
          icon={Store}
          action={<SelectInput aria-label={t('market.cropForCharts')} value={selectedCrop} onChange={(e) => setSelectedCrop(e.target.value)} options={crops} translate={tv} />}
        >
          <DataState loading={prices.loading} error={prices.error} onRetry={prices.reload} isEmpty={!comparisonRows.length} skeleton={<Skeleton height={280} />}>
            {() => <MarketComparisonChart rows={comparisonRows} />}
          </DataState>
        </Card>
        <Card title={t('market.priceTrend')} subtitle={t('market.priceTrendHint', { crop: tv(selectedCrop) })} icon={TrendingUp}>
          <DataState loading={history.loading} error={history.error} onRetry={history.reload} isEmpty={!history.data?.length} skeleton={<Skeleton height={280} />}>
            {() => <PriceTrendChart data={history.data} />}
          </DataState>
        </Card>
      </section>

      <Card title={t('market.listings')} subtitle={t('market.listingsHint')} icon={BarChart3}>
        <div className="toolbar">
          <SearchInput className="toolbar__search" value={search} onChange={setSearch} placeholder={t('market.searchPlaceholder')} label={t('market.searchLabel')} />
          <SelectInput aria-label={t('market.filterMarket')} value={market} onChange={(e) => setMarket(e.target.value)} options={markets} translate={tv} placeholder={t('market.allMarkets')} />
        </div>
        <div className="row-between wrap" style={{ marginBottom: 'var(--space-4)' }}>
          <FilterChips
            label={t('market.filterCategory')}
            value={category}
            onChange={setCategory}
            options={[{ value: '', label: t('common.all') }, ...categories.map((c) => ({ value: c, label: tv(c) }))]}
          />
          {!prices.loading && <span className="results-count">{t('market.listingsCount', { count: filtered.length })}</span>}
        </div>

        <DataState
          loading={prices.loading}
          error={prices.error}
          onRetry={prices.reload}
          isEmpty={!filtered.length}
          skeleton={<LoadingBlock rows={8} />}
          empty={<EmptyState title={t('market.noPrices')} message={t('common.noMatchText')} />}
        >
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  {COLUMNS.map((col) => (
                    <th key={col.key} className={col.numeric ? 'num' : ''} aria-sort={sort.key === col.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                      <button type="button" className="sort-btn" onClick={() => toggleSort(col.key)}>
                        {t(col.labelKey)} {sortIcon(col.key)}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr
                    key={row.id}
                    className={`is-clickable ${row.crop === selectedCrop ? 'is-selected' : ''}`}
                    onClick={() => setSelectedCrop(row.crop)}
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && setSelectedCrop(row.crop)}
                  >
                    <td>
                      <span className="fw-600">{tv(row.crop)}</span>{' '}
                      <Badge variant="neutral" className="text-xs">
                        {tv(row.category)}
                      </Badge>
                    </td>
                    <td>{tv(row.market)}</td>
                    <td className="num fw-600">{formatPKR(row.currentPrice)}</td>
                    <td className="num muted">{formatPKR(row.previousPrice)}</td>
                    <td className="num">
                      <PriceChange current={row.currentPrice} previous={row.previousPrice} />
                    </td>
                    <td className="muted">{formatDate(row.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DataState>
      </Card>
    </div>
  );
}
