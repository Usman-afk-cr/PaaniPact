import { Printer } from 'lucide-react';
import { Badge, Button, DemoTag } from '../ui';
import { formatDate, formatDateTime, formatHours, formatNumber, formatPKR } from '../../utils/format';
import './domain.css';

/**
 * Presents persisted FairCost shares without recalculating them.
 */
export function FairCostReport({ report, highlightId }) {
  const safeReport = report ?? {};
  const components = Array.isArray(safeReport.components) ? safeReport.components : [];
  const lines = Array.isArray(safeReport.lines) ? safeReport.lines : [];

  return (
    <div className="faircost">
      <div className="row-between wrap">
        <div>
          <p className="text-xs muted">{safeReport.id ?? ''}</p>
          <h3 className="faircost__title">{safeReport.sessionTitle ?? 'Sharing session'}</h3>
          <p className="text-sm muted">
            Session #{safeReport.sessionId ?? '—'} · {safeReport.tubewellName ?? 'Tubewell'} · {formatDate(safeReport.date)}
          </p>
          <p className="text-xs muted">
            Pricing: {safeReport.pricingType ?? '—'}
            {safeReport.paymentStatus == null ? ' · Payment status: Not tracked' : ` · Payment status: ${safeReport.paymentStatus}`}
          </p>
        </div>
        <div className="row wrap">
          {safeReport.isDemo && <DemoTag>DEMO DATA</DemoTag>}
          {safeReport.status && <Badge value={safeReport.status} />}
          <Button variant="secondary" size="sm" icon={Printer} onClick={() => window.print()}>
            Print
          </Button>
        </div>
      </div>

      <div className="grid grid-3 faircost__totals">
        <div className="detail-panel">
          <p className="text-xs muted">{safeReport.isIndividual ? 'Your persisted FairCost payable' : 'Persisted FairCost total'}</p>
          <p className="faircost__big">{formatPKR(safeReport.totalCost)}</p>
        </div>
        <div className="detail-panel">
          <p className="text-xs muted">Total actual hours</p>
          <p className="faircost__big">{formatHours(safeReport.totalHours)}</p>
        </div>
        <div className="detail-panel">
          <p className="text-xs muted">Cost per hour</p>
          <p className="faircost__big">{formatPKR(safeReport.costPerHour)}</p>
        </div>
      </div>
      <div>
        <p className="details-subtitle">Cost items</p>
        <ul className="equipment-list">
          {components.map((c) => (
            <li key={c.label}>
              <span>{c.label}</span>
              <span className="fw-600">{formatPKR(c.amount)}</span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <p className="details-subtitle">{safeReport.isIndividual ? 'Your persisted share' : 'Participant cost shares'}</p>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Farmer</th>
                <th className="num">Allocated</th>
                <th className="num">Actual hours</th>
                <th className="num">Overtime</th>
                <th className="num">Rate</th>
                <th className="num">Base cost</th>
                <th className="num">Overtime cost</th>
                <th className="num">Water</th>
                <th className="num">Fixed</th>
                <th className="num">Variable</th>
                <th className="num">Share</th>
                <th className="num">FairCost payable</th>
                <th>Payment status</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l) => (
                <tr key={l.farmerId} className={String(l.farmerId) === String(highlightId) ? 'is-selected' : ''}>
                  <td className="fw-600">
                    {l.name}
                    {String(l.farmerId) === String(highlightId) ? ' (you)' : ''}
                  </td>
                  <td className="num">{formatHours(l.allocatedHours)}</td>
                  <td className="num">{l.hours == null ? '—' : formatHours(l.hours)}</td>
                  <td className={`num ${(l.overtimeHours ?? 0) > 0 ? 'form-hint-warning' : ''}`}>
                    {l.overtimeHours == null ? '—' : formatHours(l.overtimeHours)}
                  </td>
                  <td className="num">{l.hourlyRate == null ? '—' : `${formatPKR(l.hourlyRate)}/h`}</td>
                  <td className="num">{formatPKR(l.baseCost)}</td>
                  <td className="num">{l.overtimeCost == null ? '—' : formatPKR(l.overtimeCost)}</td>
                  <td className="num">{l.actualWaterM3 == null ? '—' : `${formatNumber(l.actualWaterM3)} m³`}</td>
                  <td className="num">{formatPKR(l.fixedCost)}</td>
                  <td className="num">{formatPKR(l.variableCost)}</td>
                  <td className="num">{l.sharePct}%</td>
                  <td className="num fw-600">{formatPKR(l.amount)}</td>
                  <td>{l.paymentStatus ?? 'Not tracked'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-xs muted">
        Formula: {safeReport.formula ?? 'Backend FairCost report.'}. Generated {formatDateTime(safeReport.generatedAt)}.
      </p>
    </div>
  );
}
