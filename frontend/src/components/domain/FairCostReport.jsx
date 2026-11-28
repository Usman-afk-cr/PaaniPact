import { Printer } from 'lucide-react';
import { Button, DemoTag } from '../ui';
import { formatDate, formatDateTime, formatHours, formatPKR } from '../../utils/format';
import './domain.css';

/**
 * Presents a FairCost report. It only displays the data it is given – the calculation lives in
 * the service layer (demo calculation now, backend later).
 */
export function FairCostReport({ report, highlightId }) {
  return (
    <div className="faircost">
      <div className="row-between wrap">
        <div>
          <p className="text-xs muted">{report.id}</p>
          <h3 className="faircost__title">{report.sessionTitle}</h3>
          <p className="text-sm muted">
            {report.tubewellName} · {formatDate(report.date)}
          </p>
        </div>
        <div className="row wrap">
          {report.isDemo && <DemoTag>DEMO DATA</DemoTag>}
          <Button variant="secondary" size="sm" icon={Printer} onClick={() => window.print()}>
            Print
          </Button>
        </div>
      </div>

      <div className="grid grid-3 faircost__totals">
        <div className="detail-panel">
          <p className="text-xs muted">Total cost</p>
          <p className="faircost__big">{formatPKR(report.totalCost)}</p>
        </div>
        <div className="detail-panel">
          <p className="text-xs muted">Total hours used</p>
          <p className="faircost__big">{formatHours(report.totalHours)}</p>
        </div>
        <div className="detail-panel">
          <p className="text-xs muted">Cost per hour</p>
          <p className="faircost__big">{formatPKR(report.costPerHour)}</p>
        </div>
      </div>

      <div>
        <p className="details-subtitle">Cost items</p>
        <ul className="equipment-list">
          {report.components.map((c) => (
            <li key={c.label}>
              <span>{c.label}</span>
              <span className="fw-600">{formatPKR(c.amount)}</span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <p className="details-subtitle">Each farmer's share</p>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Farmer</th>
                <th className="num">Hours</th>
                <th className="num">Share</th>
                <th className="num">Amount</th>
              </tr>
            </thead>
            <tbody>
              {report.lines.map((l) => (
                <tr key={l.farmerId} className={l.farmerId === highlightId ? 'is-selected' : ''}>
                  <td className="fw-600">
                    {l.name}
                    {l.farmerId === highlightId ? ' (you)' : ''}
                  </td>
                  <td className="num">{formatHours(l.hours)}</td>
                  <td className="num">{l.sharePct}%</td>
                  <td className="num fw-600">{formatPKR(l.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-xs muted">
        Formula: {report.formula}. Generated {formatDateTime(report.generatedAt)}.
      </p>
    </div>
  );
}
