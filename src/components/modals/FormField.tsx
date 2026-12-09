import { type ReactNode } from 'react';

interface FormFieldProps {
  readonly id: string;
  readonly label: string;
  readonly error?: string;
  readonly className?: string;
  readonly headerAction?: ReactNode;
  readonly children: ReactNode;
}

/**
 * Reusable accessible form field wrapper pairing a label, control slot,
 * optional helper action, and aria-live error alert message.
 */
export function FormField({
  id,
  label,
  error,
  className,
  headerAction,
  children,
}: FormFieldProps) {
  return (
    <div className={className}>
      <div className="flex items-center justify-between mb-1">
        <label htmlFor={id} className="block text-xs font-medium text-slate-700">
          {label}
        </label>
        {headerAction}
      </div>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs text-red-700" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

interface TextInputFieldProps {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly type?: 'text' | 'number' | 'date';
  readonly placeholder?: string;
  readonly error?: string;
  readonly className?: string;
  readonly monospace?: boolean;
  readonly required?: boolean;
  readonly min?: number;
  readonly max?: number;
}

const BASE_INPUT_CLASS =
  'w-full min-h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-md';

/** Reusable validated input field with automatic aria-invalid and aria-describedby wiring. */
export function TextInputField({
  id,
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  error,
  className,
  monospace = false,
  required = true,
  min,
  max,
}: TextInputFieldProps) {
  return (
    <FormField id={id} label={label} error={error} className={className}>
      <input
        id={id}
        type={type}
        required={required}
        min={min}
        max={max}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={monospace ? `${BASE_INPUT_CLASS} font-mono` : BASE_INPUT_CLASS}
      />
    </FormField>
  );
}
