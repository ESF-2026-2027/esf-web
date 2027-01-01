import { useId, type SelectHTMLAttributes } from 'react';

type Props = SelectHTMLAttributes<HTMLSelectElement> & { label: string; hint?: string; error?: string };

export function FieldSelect({ label, hint, error, id, children, ...props }: Props) {
  const auto = useId();
  const selectId = id ?? auto;
  const help = error ?? hint;
  return (
    <div className="ui-field">
      <label htmlFor={selectId}>{label}</label>
      <select id={selectId} aria-invalid={!!error} aria-describedby={help ? `${selectId}-help` : undefined} {...props}>
        {children}
      </select>
      {help && (
        <small id={`${selectId}-help`} className={error ? 'ui-error' : undefined}>{help}</small>
      )}
    </div>
  );
}
