import { Plus, Trash } from 'lucide-react';
import { Button } from '../ui';
import { formatPKR } from '../../utils/format';
import './domain.css';

/** Editable list of { label, amount } cost items with a running total. */
export function CostItemsEditor({ items, onChange }) {
  const set = (index, key, value) => onChange(items.map((item, i) => (i === index ? { ...item, [key]: value } : item)));
  const total = items.reduce((s, i) => s + (Number(i.amount) || 0), 0);
  return (
    <div className="cost-items">
      {items.map((item, index) => (
        <div key={index} className="cost-items__row">
          <input className="input" aria-label={`Cost item ${index + 1}`} placeholder="e.g. Electricity bill" value={item.label} onChange={(e) => set(index, 'label', e.target.value)} />
          <input className="input" aria-label={`Amount ${index + 1}`} type="number" min="0" step="50" placeholder="Rs" value={item.amount} onChange={(e) => set(index, 'amount', e.target.value)} />
          <Button variant="ghost" size="sm" icon={Trash} aria-label="Remove item" onClick={() => onChange(items.filter((_, i) => i !== index))} disabled={items.length === 1} />
        </div>
      ))}
      <div className="row-between">
        <Button variant="ghost" size="sm" icon={Plus} onClick={() => onChange([...items, { label: '', amount: '' }])}>
          Add item
        </Button>
        <span className="fw-600">Total: {formatPKR(total)}</span>
      </div>
    </div>
  );
}
