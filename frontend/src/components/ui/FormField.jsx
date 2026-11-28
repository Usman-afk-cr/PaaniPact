import { useId } from 'react';

/**
 * Label + control + error/hint text with accessibility wiring.
 *   <FormField label="Crop" error={errors.crop}>{(props) => <input className="input" {...props} />}</FormField>
 * The render function receives { id, 'aria-invalid', 'aria-describedby' }.
 */
export function FormField({ label, error, hint, required, children, className = '' }) {
  const id = useId();
  const messageId = `${id}-message`;
  const controlProps = {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error || hint ? messageId : undefined,
  };

  return (
    <div className={`field ${error ? 'field--error' : ''} ${className}`}>
      {label && (
        <label htmlFor={id} className="field__label">
          {label}
          {required && (
            <span className="field__required" aria-hidden="true">
              {' '}
              *
            </span>
          )}
        </label>
      )}
      {typeof children === 'function' ? children(controlProps) : children}
      {(error || hint) && (
        <p id={messageId} className={error ? 'field__error' : 'field__hint'}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

/** Select with string options (shown via `translate`) or { value, label } objects. */
export function SelectInput({ options, placeholder, translate, ...props }) {
  return (
    <select className="input" {...props}>
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((option) => {
        const value = typeof option === 'string' || typeof option === 'number' ? option : option.value;
        const text = typeof option === 'string' || typeof option === 'number' ? (translate ? translate(option) : option) : option.label;
        return (
          <option key={value} value={value}>
            {text}
          </option>
        );
      })}
    </select>
  );
}

/** On/off switch. */
export function Toggle({ checked, onChange, label, description, name, disabled }) {
  return (
    <label className={`toggle ${disabled ? 'toggle--disabled' : ''}`}>
      <span className="toggle__text">
        <span className="toggle__label">{label}</span>
        {description && <span className="toggle__description">{description}</span>}
      </span>
      <input type="checkbox" role="switch" className="toggle__input" name={name} checked={Boolean(checked)} onChange={onChange} disabled={disabled} />
      <span className="toggle__track" aria-hidden="true">
        <span className="toggle__thumb" />
      </span>
    </label>
  );
}
