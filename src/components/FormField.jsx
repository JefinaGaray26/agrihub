
// One labelled form control with an error message and an optional hint.
// "as" can be "input" (default), "textarea" or "select".

export default function FormField({
  id,
  label,
  error,
  hint,
  as = 'input',
  required = false,
  className = '',
  ...controlProps
}) {
  const Control = as;

  const describedBy = error
    ? `${id}-error`
    : hint
      ? `${id}-hint`
      : undefined;

  return (
    <div
      className={`field agri-field ${error ? 'has-error' : ''}`}
    >
      <label className="agri-field-label" htmlFor={id}>
        {label}
        {required && (
          <span className="req" aria-hidden="true">
            {' '}*
          </span>
        )}
      </label>

      <Control
        id={id}
        name={id}
        required={required}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={describedBy}
        className={`agri-field-control ${className}`.trim()}
        {...controlProps}
      />

      {hint && !error && (
        <p id={`${id}-hint`} className="field-hint agri-field-hint">
          {hint}
        </p>
      )}

      {error && (
        <p id={`${id}-error`} className="field-error agri-field-error">
          {error}
        </p>
      )}
    </div>
  );
}
