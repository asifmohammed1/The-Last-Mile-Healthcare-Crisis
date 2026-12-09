import { CheckCircle2, X } from 'lucide-react';

interface ToastBannerProps {
  readonly message: string | null;
  readonly onDismiss: () => void;
}

/** Accessible polite live-region toast notification banner. */
export function ToastBanner({ message, onDismiss }: ToastBannerProps) {
  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed bottom-4 right-4 z-50 max-w-sm w-full pointer-events-none"
    >
      {message && (
        <div className="pointer-events-auto flex items-center justify-between gap-3 bg-slate-900 text-white px-4 py-3 rounded-lg shadow-md text-sm">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
            <span>{message}</span>
          </span>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="p-1 text-slate-400 hover:text-white rounded cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
