import { useId, type InputHTMLAttributes } from 'react';

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string };

export function Field({ label, hint, error, id, ...props }: Props) {
  const auto = useId();
  const inputId = id ?? auto;
  const help = error ?? hint;
  return (
    <div className="ui-field">
      <label htmlFor={inputId}>{label}</label>
      <input id={inputId} aria-invalid={!!error} aria-describedby={help ? `${inputId}-help` : undefined} {...props} />
      {help && (
        <small id={`${inputId}-help`} className={error ? 'ui-error' : undefined}>{help}</small>
      )}
    </div>
  );
}
