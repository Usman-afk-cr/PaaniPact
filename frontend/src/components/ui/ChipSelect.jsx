import { Check } from 'lucide-react';

/**
 * Multi-select as a row of toggle chips (e.g. "primary crops").
 * @param options    array of values (strings)
 * @param value      array of selected values
 * @param translate  function to display a value in the current language
 */
export function ChipSelect({ options, value = [], onChange, translate = (v) => v, label, id }) {
  const toggle = (option) => onChange(value.includes(option) ? value.filter((v) => v !== option) : [...value, option]);
  return (
    <div className="chips" role="group" aria-label={label} id={id}>
      {options.map((option) => {
        const active = value.includes(option);
        return (
          <button key={option} type="button" className={`chip ${active ? 'chip--active' : ''}`} aria-pressed={active} onClick={() => toggle(option)}>
            {active && <Check size={13} aria-hidden="true" />}
            {translate(option)}
          </button>
        );
      })}
    </div>
  );
}
