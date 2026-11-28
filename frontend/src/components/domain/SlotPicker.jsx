import { useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import { Badge, EmptyState } from '../ui';
import { formatShortDate, formatTimeRange } from '../../utils/format';
import './domain.css';

/**
 * Date tabs + a grid of time slots. Farmers select back-to-back slots on one day.
 *
 * @param slots     slots with derived `state` (open/requested/booked/shared/blocked) and `mine`
 * @param selected  array of slot ids
 * @param onChange  receives the new array of slot ids
 * @param mode      'book' → open and requested slots are selectable · 'share' → only open slots
 *                  'view' → nothing selectable (owner view uses its own controls)
 */
export function SlotPicker({ slots, selected = [], onChange, mode = 'book', renderSlotExtra }) {
  const dates = useMemo(() => [...new Set(slots.map((s) => s.date))].sort(), [slots]);
  const [activeDate, setActiveDate] = useState(null);
  const date = dates.includes(activeDate) ? activeDate : dates[0];
  const daySlots = slots.filter((s) => s.date === date);

  const selectable = (slot) => (mode === 'share' ? slot.state === 'open' : mode === 'book' ? (slot.state === 'open' || slot.state === 'requested') && !slot.mine : false);

  const toggle = (slot) => {
    if (!onChange || !selectable(slot)) return;
    const current = slots.filter((s) => selected.includes(s.id)).sort((a, b) => a.startTime.localeCompare(b.startTime));
    if (selected.includes(slot.id)) {
      // Only the first or last slot can be removed, so the selection stays back-to-back.
      if (current[0]?.id === slot.id || current[current.length - 1]?.id === slot.id) onChange(selected.filter((id) => id !== slot.id));
      else onChange([slot.id]);
      return;
    }
    const sameDay = current.length && current[0].date === slot.date;
    const touches = sameDay && (current[current.length - 1].endTime === slot.startTime || current[0].startTime === slot.endTime);
    onChange(touches ? [...selected, slot.id] : [slot.id]);
  };

  if (!slots.length) return <EmptyState title="No upcoming slots" message="The owner hasn't published any free time slots yet." />;

  return (
    <div className="slot-picker">
      <div className="chips slot-picker__dates" role="tablist" aria-label="Choose a date">
        {dates.map((d) => {
          const free = slots.filter((s) => s.date === d && selectable(s)).length;
          return (
            <button key={d} type="button" role="tab" aria-selected={d === date} className={`chip ${d === date ? 'chip--active' : ''}`} onClick={() => setActiveDate(d)}>
              {formatShortDate(d)}
              {mode !== 'view' && <span className="chip__count">{free}</span>}
            </button>
          );
        })}
      </div>
      <ul className="slot-grid">
        {daySlots.map((slot) => {
          const isSelected = selected.includes(slot.id);
          const canPick = selectable(slot);
          return (
            <li key={slot.id}>
              <button
                type="button"
                className={`slot slot--${slot.state} ${isSelected ? 'slot--selected' : ''} ${slot.mine ? 'slot--mine' : ''}`}
                onClick={() => toggle(slot)}
                disabled={mode !== 'view' && !canPick}
                aria-pressed={mode === 'view' ? undefined : isSelected}
              >
                <span className="slot__time">{formatTimeRange(slot.startTime, slot.endTime)}</span>
                <span className="slot__meta">
                  {slot.state === 'blocked' && <Lock size={12} aria-hidden="true" />}
                  <Badge value={slot.mine ? undefined : slot.state} variant={slot.mine ? 'blue' : undefined}>
                    {slot.mine ? 'Your request' : undefined}
                  </Badge>
                  {slot.state === 'requested' && !slot.mine && <span className="text-xs muted">{slot.pendingCount} pending</span>}
                </span>
                {renderSlotExtra?.(slot)}
              </button>
            </li>
          );
        })}
      </ul>
      {mode !== 'view' && <p className="text-xs muted">Tip: select several back-to-back slots on the same day for a longer turn. “Requested” slots can still be requested – the owner confirms one farmer.</p>}
    </div>
  );
}
