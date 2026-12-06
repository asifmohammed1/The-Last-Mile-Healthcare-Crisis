import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  readonly children: ReactNode;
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

  public componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Error state is surfaced via accessible fallback UI without exposing internals.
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
              className="min-h-10 px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md transition-colors cursor-pointer"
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
