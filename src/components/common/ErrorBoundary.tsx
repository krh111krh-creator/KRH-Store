import React from 'react';
import { ShieldAlert, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  public constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error): void {
    // Log sanitized diagnostic tag without exposing internals to end users
    console.error('[KRH UI Boundary]: Component render error caught safely.', error.name);
  }

  private handleReload = (): void => {
    this.setState({ hasError: false });
    window.location.assign('/');
  };

  public render(): React.ReactNode {
    if (this.state.hasError) {
      const isArabic = document.documentElement.getAttribute('lang') !== 'en';
      return (
        <div className="flex min-h-screen items-center justify-center bg-base p-6 text-fg">
          <div className="w-full max-w-md rounded-2xl border border-subtle bg-surface p-8 text-center shadow-2xl">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <h1 className="mb-2 text-xl font-bold">
              {isArabic ? 'حدث خطأ غير متوقع في العرض' : 'Something went wrong'}
            </h1>
            <p className="mb-6 text-sm text-fg-secondary">
              {isArabic
                ? 'تم احتواء الخطأ بأمان لحماية جلستك. يرجى إعادة تحميل الصفحة للمتابعة.'
                : 'The error was safely contained. Please reload the page to continue.'}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-accent-fg hover:bg-accent-hover transition-colors"
            >
              <RefreshCw className="h-4 w-4" />
              {isArabic ? 'إعادة التحميل' : 'Reload Application'}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
