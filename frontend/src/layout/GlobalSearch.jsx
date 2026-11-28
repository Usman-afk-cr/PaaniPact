import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Search } from 'lucide-react';
import { navItemsFor } from './navigation';
import { useClickOutside } from '../hooks/useClickOutside';
import { useAuth } from '../context/AuthContext';

/** Top-bar search: jump to a page of the current role; farmers can also search tubewells. */
export function GlobalSearch() {
  const navigate = useNavigate();
  const { role } = useAuth();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef(null);

  useClickOutside(containerRef, () => setOpen(false), open);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const pages = navItemsFor(role)
      .filter((item) => `${item.label} ${item.keywords}`.toLowerCase().includes(q))
      .map((item) => ({ key: item.path, icon: item.icon, label: item.label, hint: 'Page', to: item.path }));
    const extras = role === 'farmer' ? [{ key: 'find', icon: MapPin, label: `Search tubewells for "${query.trim()}"`, hint: 'Map', to: `/farmer/find?q=${encodeURIComponent(query.trim())}` }] : [];
    return [...pages.slice(0, 6), ...extras];
  }, [query, role]);

  const go = (result) => {
    navigate(result.to);
    setQuery('');
    setOpen(false);
  };

  const onKeyDown = (event) => {
    if (!results.length) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((i) => (i + 1) % results.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((i) => (i - 1 + results.length) % results.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      go(results[activeIndex]);
    }
  };

  return (
    <div className="global-search" ref={containerRef}>
      <Search size={16} className="global-search__icon" aria-hidden="true" />
      <input
        type="search"
        className="input global-search__input"
        placeholder="Search pages…"
        aria-label="Search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActiveIndex(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        role="combobox"
        aria-expanded={open && results.length > 0}
        aria-controls="global-search-results"
      />
      {open && results.length > 0 && (
        <ul id="global-search-results" className="dropdown global-search__results" role="listbox">
          {results.map((result, index) => {
            const Icon = result.icon;
            return (
              <li key={result.key} role="option" aria-selected={index === activeIndex}>
                <button type="button" className={`dropdown__item ${index === activeIndex ? 'dropdown__item--active' : ''}`} onMouseEnter={() => setActiveIndex(index)} onClick={() => go(result)}>
                  <Icon size={16} aria-hidden="true" />
                  <span className="dropdown__label">{result.label}</span>
                  <span className="dropdown__hint">{result.hint}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
