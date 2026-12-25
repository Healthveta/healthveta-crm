import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  isQuotaError: boolean;
  isPermissionError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
      isQuotaError: false,
      isPermissionError: false,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const raw = error?.message || 'Unexpected application error';
    const isQuotaError = raw.toLowerCase().includes('quota exceeded');
    const isPermissionError =
      raw.toLowerCase().includes('insufficient permissions') ||
      raw.toLowerCase().includes('permission_denied');

    let friendly = raw;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.error) {
        friendly = parsed.error;
      }
    } catch {
      // keep raw string
    }

    return {
      hasError: true,
      errorMessage: friendly,
      isQuotaError,
      isPermissionError,
    };
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#E2E8F0] rounded-xl p-6">
          <div className="flex items-center gap-3 text-[#DC2626] mb-3">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <h1 className="text-base font-semibold text-[#0B2545]">
              {this.state.isQuotaError
                ? 'Daily Firestore Quota Reached'
                : this.state.isPermissionError
                  ? 'Access Restricted'
                  : 'Something went wrong'}
            </h1>
          </div>
          <p className="text-sm text-[#475569] leading-relaxed mb-5">
            {this.state.isQuotaError
              ? 'Your free-tier Firestore daily quota has been reached. Usage resets at midnight Pacific Time.'
              : this.state.errorMessage}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1D6FD6] hover:bg-[#1557B0] rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reload CRM
          </button>
        </div>
      </div>
    );
  }
}
