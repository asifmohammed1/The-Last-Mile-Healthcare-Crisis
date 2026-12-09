import { Component, type ErrorInfo, type ReactNode } from 'react';
import { UI_BUTTON_PRIMARY } from './ui/styles.ts';

interface ErrorBoundaryProps {
  readonly children: ReactNode;
  readonly onError?: (error: Error, info: ErrorInfo) => void;
}

interface ErrorBoundaryState {
  readonly hasError: boolean;
}

/**
 * Top-level React Error Boundary preventing unhandled UI exceptions from
 * producing a blank screen, with a clean recovery action.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    this.props.onError?.(error, info);
  }

  private handleReload = (): void => {
    this.setState({ hasError: false });
    window.location.reload();
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div
            role="alert"
            className="max-w-md w-full bg-white border border-slate-200 rounded-lg p-6 space-y-4"
          >
            <h1 className="text-lg font-semibold text-slate-900">
              Something went wrong displaying this view
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Your local clinic inventory records remain safely stored in this browser. Reload the
              application to continue tracking stock levels.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className={UI_BUTTON_PRIMARY}
            >
              Reload Application
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
