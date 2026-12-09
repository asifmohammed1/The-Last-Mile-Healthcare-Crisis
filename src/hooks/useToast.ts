import { useCallback, useEffect, useState } from 'react';
import { UI_CONFIG } from '../config/constants.ts';

export interface ToastController {
  readonly toastMessage: string | null;
  readonly showToast: (message: string) => void;
  readonly dismissToast: () => void;
}

/** Manages timed accessible toast notifications with automatic cleanup. */
export function useToast(durationMs: number = UI_CONFIG.TOAST_DURATION_MS): ToastController {
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!toastMessage) {
      return undefined;
    }
    const timer = window.setTimeout(() => setToastMessage(null), durationMs);
    return () => window.clearTimeout(timer);
  }, [toastMessage, durationMs]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  const dismissToast = useCallback(() => {
    setToastMessage(null);
  }, []);

  return { toastMessage, showToast, dismissToast };
}
