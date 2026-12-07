import React, { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('LUXORA ErrorBoundary caught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8F5EF] dark:bg-[#101010] text-[#171717] dark:text-[#F8F5EF] p-6">
          <div className="max-w-md w-full border border-black/10 dark:border-white/10 rounded-xl p-8 bg-white dark:bg-[#171717]">
            <p className="text-xs tracking-widest uppercase text-[#9A7B3E] dark:text-[#D6B779] mb-2">
              LUXORA Luxury Dining
            </p>
            <h2 className="font-display text-3xl font-semibold mb-3">
              We encountered a brief interruption
            </h2>
            <p className="text-sm text-[#171717]/70 dark:text-[#F8F5EF]/70 mb-6">
              Our hospitality service experienced a temporary state error. Reloading restores your session.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium rounded-lg bg-[#101010] text-[#F8F5EF] dark:bg-[#D6B779] dark:text-[#101010] hover:opacity-90 transition-opacity"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
