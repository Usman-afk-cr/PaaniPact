import { Search, X } from 'lucide-react';

/** Text input with a search icon and a clear (×) button. */
export function SearchInput({ value, onChange, placeholder = 'Search…', label = 'Search', className = '', ...props }) {
  return (
    <div className={`search-input ${className}`}>
      <Search size={16} className="search-input__icon" aria-hidden="true" />
      <input
        type="search"
        className="input search-input__field"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        {...props}
      />
      {value && (
        <button type="button" className="search-input__clear" onClick={() => onChange('')} aria-label="Clear search">
          <X size={14} />
        </button>
      )}
    </div>
  );
}
