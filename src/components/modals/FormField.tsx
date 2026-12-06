import { ReactNode } from 'react';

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
