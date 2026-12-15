export default function FormField({
  label,
  htmlFor,
  error,
  hint,
  children,
  required = false,
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={htmlFor}
        className="text-label text-text-primary"
      >
        {label}

        {required && (
          <span
            aria-hidden="true"
            className="ml-1 text-danger"
          >
            *
          </span>
        )}
      </label>

      {children}

      {hint && (
        <p
          id={`${htmlFor}-hint`}
          className="text-caption text-text-secondary"
        >
          {hint}
        </p>
      )}

      {error && (
        <p
          id={`${htmlFor}-error`}
          role="alert"
          className="text-caption text-danger"
        >
          {error}
        </p>
      )}
    </div>
  );
}