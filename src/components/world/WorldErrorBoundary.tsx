'use client';

import Link from 'next/link';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { FaCube } from 'react-icons/fa';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export default class WorldErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('3D World error boundary caught:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-6 py-12">
          <div className="panel max-w-lg p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)]">
              <FaCube className="text-2xl text-[var(--accent-cyan)]" aria-hidden="true" />
            </div>
            <h1 className="heading-lg mt-6 font-semibold">
              3D World <span className="gradient-text">Unavailable</span>
            </h1>
            <p className="mt-4 text-sm leading-7 text-[var(--text-secondary)]">
              Something went wrong initializing the 3D scene or physics engine on this device. You can retry or return to the classic portfolio.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false })}
                className="btn-cyber-secondary cursor-pointer"
              >
                Retry
              </button>
              <Link href="/" className="btn-cyber">
                Back to Portfolio
              </Link>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
