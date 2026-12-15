import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Home, RotateCcw } from 'lucide-react';
import { logRecipientCrash } from '../lib/monitoring';

export interface ErrorBoundaryProps {
  children: ReactNode;
  /** 'app' renders a full-viewport fallback; 'chapter' renders an inline card fallback */
  variant?: 'app' | 'chapter';
  /** Optional chapter or route identifier for structured crash logging */
  scopeName?: string;
  /** Optional gift slug for structured crash logging */
  giftSlug?: string;
  /** Optional key that resets the error boundary when changed */
  resetKey?: string | number;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    logRecipientCrash(error, {
      slug: this.props.giftSlug,
      chapter: this.props.scopeName ?? this.props.variant ?? 'app',
      componentStack: info.componentStack ?? undefined,
    });
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (
      this.state.hasError &&
      this.props.resetKey !== undefined &&
      prevProps.resetKey !== this.props.resetKey
    ) {
      this.setState({ hasError: false });
    }
  }

  private handleTryAgain = () => {
    this.setState({ hasError: false });
    this.props.onReset?.();
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isChapter = this.props.variant === 'chapter';

    if (isChapter) {
      return (
        <section
          role="alert"
          data-testid="chapter-error-fallback"
          className="mx-auto my-4 w-full max-w-xl rounded-[2rem] border border-[#D8C39E] bg-[#FAF7F0] px-6 py-8 text-center text-[#233329] shadow-[0_18px_40px_-24px_rgba(25,39,30,0.28)] sm:px-8"
        >
          <p className="font-hand text-xl text-[#8B4D57]">
            A delicate page paused
          </p>
          <h2 className="mt-1.5 font-serif text-2xl font-semibold text-[#233329]">
            This keepsake moment couldn&rsquo;t open right now
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[#536358] sm:text-sm">
            The rest of the gift is still intact. Try reloading this chapter or return home anytime.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={this.handleTryAgain}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full bg-[#233529] px-5 py-2 text-xs font-semibold text-[#FAF7F0] transition-colors hover:bg-[#19271E] whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Try Again</span>
            </button>
            <a
              href="/"
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full border border-[#D8C39E] bg-[#FCF9F2] px-5 py-2 text-xs font-semibold text-[#233329] transition-colors hover:bg-white whitespace-nowrap"
            >
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Return to Homepage</span>
            </a>
          </div>
        </section>
      );
    }

    return (
      <main
        role="alert"
        data-testid="app-error-fallback"
        className="flex min-h-dvh w-full flex-col items-center justify-center bg-[#C5D1C6] px-5 py-12 text-center text-[#233329]"
      >
        <div className="mx-auto w-full max-w-md rounded-3xl border border-[#D8C39E] bg-[#FAF7F0] p-7 shadow-[0_24px_54px_-24px_rgba(25,39,30,0.32)] sm:p-9">
          <div
            aria-hidden="true"
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#C4A468] bg-[#F3ECDC] font-serif text-2xl font-semibold text-[#7A5F2E]"
          >
            D
          </div>
          <p className="mt-4 font-hand text-2xl text-[#8B4D57]">
            Something slipped off the desk
          </p>
          <h1 className="mt-1.5 font-serif text-3xl font-semibold text-[#233329]">
            We hit an unexpected pause
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#536358]">
            Your saved drafts are safely kept in your browser. Try reloading this view or head back to the homepage.
          </p>
          <div className="mt-6 flex flex-col items-stretch justify-center gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={this.handleTryAgain}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[#233529] px-5 py-2.5 text-sm font-semibold text-[#FAF7F0] transition-colors hover:bg-[#19271E] whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Try Again</span>
            </button>
            <a
              href="/"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[#D8C39E] bg-[#FCF9F2] px-5 py-2.5 text-sm font-semibold text-[#233329] transition-colors hover:bg-white whitespace-nowrap"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              <span>Return to Homepage</span>
            </a>
          </div>
        </div>
      </main>
    );
  }
}
