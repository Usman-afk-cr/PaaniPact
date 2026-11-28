/**
 * Tiny validation toolkit for forms.
 *
 *   const rules = { name: [required()], area: [required(), minNumber(0.5)] };
 *   const errors = validate(values, rules);   // → { area: 'Must be at least 0.5' }
 *
 * Each rule is (value, allValues) → error message or undefined.
 */

const isEmpty = (value) =>
  value === undefined || value === null || (Array.isArray(value) ? value.length === 0 : String(value).trim() === '');

export const required =
  (message = 'This field is required') =>
  (value) =>
    isEmpty(value) ? message : undefined;

export const minNumber =
  (min, message = `Must be at least ${min}`) =>
  (value) =>
    !isEmpty(value) && Number(value) < min ? message : undefined;

export const maxNumber =
  (max, message = `Must be at most ${max}`) =>
  (value) =>
    !isEmpty(value) && Number(value) > max ? message : undefined;

export const minLength =
  (min, message = `Must be at least ${min} characters`) =>
  (value) =>
    !isEmpty(value) && String(value).length < min ? message : undefined;

export const maxLength =
  (max, message = `Must be ${max} characters or fewer`) =>
  (value) =>
    !isEmpty(value) && String(value).length > max ? message : undefined;

export const pattern =
  (regex, message = 'Invalid format') =>
  (value) =>
    !isEmpty(value) && !regex.test(String(value)) ? message : undefined;

export const matchesField =
  (otherField, message = 'Values do not match') =>
  (value, values) =>
    !isEmpty(value) && value !== values[otherField] ? message : undefined;

/** Date must be on/after the date in another field (both "YYYY-MM-DD"). */
export const dateOnOrAfter =
  (otherField, message = 'Date is too early') =>
  (value, values) =>
    !isEmpty(value) && !isEmpty(values[otherField]) && value < values[otherField] ? message : undefined;

/** Date must be on/after a fixed date (e.g. today). */
export const dateNotBefore =
  (minDate, message = 'Choose today or a future date') =>
  (value) =>
    !isEmpty(value) && value < minDate ? message : undefined;

export function validate(values, rules) {
  const errors = {};
  Object.entries(rules).forEach(([field, fieldRules]) => {
    for (const rule of fieldRules) {
      const error = rule(values[field], values);
      if (error) {
        errors[field] = error;
        break;
      }
    }
  });
  return errors;
}

/** Pakistani mobile number: 03XX-XXXXXXX. */
export const PHONE_PATTERN = /^03\d{2}-\d{7}$/;
export const PHONE_MESSAGE = 'Use the format 03XX-XXXXXXX';
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Formats phone input while typing: digits only (max 11) with a dash after the 4th digit.
 * "03001234567" → "0300-1234567"
 */
export const formatPhoneInput = (value = '') => {
  const digits = String(value).replace(/\D/g, '').slice(0, 11);
  return digits.length > 4 ? `${digits.slice(0, 4)}-${digits.slice(4)}` : digits;
};

/** Normalises a stored/typed phone to "03XX-XXXXXXX" so lookups match. */
export const normalizePhone = (phone = '') => formatPhoneInput(phone);
