import { useCallback, useState } from 'react';
import { validate } from '../utils/validators';

/**
 * Manages form values, validation errors and the submitting state.
 *
 *   const form = useForm(initialValues, rules);
 *   <form onSubmit={form.handleSubmit(async (values) => save(values))}>
 *     <input name="name" value={form.values.name} onChange={form.handleChange} />
 *     {form.errors.name}
 *
 * Errors appear after the first submit attempt, then update live as the user types.
 */
export function useForm(initialValues, rules = {}) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const setFieldValue = useCallback(
    (name, value) => {
      setValues((prev) => {
        const next = { ...prev, [name]: value };
        if (submitted) setErrors(validate(next, rules));
        return next;
      });
    },
    [rules, submitted],
  );

  const handleChange = useCallback(
    (event) => {
      const { name, value, type, checked } = event.target;
      setFieldValue(name, type === 'checkbox' ? checked : value);
    },
    [setFieldValue],
  );

  const handleSubmit = (onValid) => async (event) => {
    event?.preventDefault();
    setSubmitted(true);
    const nextErrors = validate(values, rules);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await onValid(values);
    } finally {
      setSubmitting(false);
    }
  };

  const reset = useCallback((nextValues = initialValues) => {
    setValues(nextValues);
    setErrors({});
    setSubmitted(false);
  }, [initialValues]);

  return { values, errors, submitting, handleChange, setFieldValue, handleSubmit, reset, setValues };
}
