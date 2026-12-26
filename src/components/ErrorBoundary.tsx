import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || '예기치 않은 오류가 발생했습니다.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#072240] text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#0b2d4d] border border-sky-300/30 p-6 shadow-2xl space-y-4">
            <h1 className="text-lg font-bold text-sky-100">일시적인 오류가 발생했습니다</h1>
            <p className="text-xs text-sky-200/85 leading-relaxed break-all">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full h-10 rounded-xl bg-white text-[#0b2d4d] text-xs font-bold hover:bg-sky-50 transition-colors cursor-pointer"
            >
              페이지 새로고침
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
