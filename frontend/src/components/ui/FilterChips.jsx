/**
 * Row of pill buttons for picking one filter value.
 * `options` can be strings or { value, label, count }.
 * Use value "" for an "All" option.
 */
export function FilterChips({ options, value, onChange, label = 'Filter' }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {options.map((option) => {
        const opt = typeof option === 'string' ? { value: option, label: option } : option;
        const active = opt.value === value;
        return (
          <button
            key={opt.value || 'all'}
            type="button"
            className={`chip ${active ? 'chip--active' : ''}`}
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
          >
            {opt.label}
            {opt.count !== undefined && <span className="chip__count">{opt.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Two-to-four option toggle (e.g. Light / Dark, Week / Month). */
export function SegmentedControl({ options, value, onChange, label }) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map(({ value: optionValue, label: optionLabel, icon: Icon }) => (
        <button
          key={optionValue}
          type="button"
          role="radio"
          aria-checked={value === optionValue}
          className={`segmented__option ${value === optionValue ? 'segmented__option--active' : ''}`}
          onClick={() => onChange(optionValue)}
        >
          {Icon && <Icon size={16} aria-hidden="true" />}
          {optionLabel}
        </button>
      ))}
    </div>
  );
}
