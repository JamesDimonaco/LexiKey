"use client";

import { Component, ReactNode } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { trackError } from "@/hooks/usePostHog";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    trackError(error, {
      component: "ErrorBoundary",
      extra: { componentStack: errorInfo.componentStack },
    });

    console.error("[ErrorBoundary]", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <>
          <SiteHeader>{null}</SiteHeader>
          <main
            id="main"
            tabIndex={-1}
            className="mx-auto max-w-2xl px-4 py-16 outline-none sm:px-6"
          >
            <div role="alert">
              <h1 className="text-3xl font-bold sm:text-4xl">Something went wrong</h1>
              <p className="mb-8 mt-2 text-lg text-muted-foreground">
                We&apos;ve been told about it. Refresh the page to try again.
              </p>
              <Button
                variant="action"
                size="lg"
                onClick={() => window.location.reload()}
              >
                Refresh the page
              </Button>
              {process.env.NODE_ENV === "development" && this.state.error && (
                <details className="mt-6 text-left">
                  <summary className="text-muted-foreground">
                    Error details (dev only)
                  </summary>
                  <pre className="mt-2 overflow-auto rounded-xl bg-muted p-4 text-sm">
                    {this.state.error.message}
                    {"\n\n"}
                    {this.state.error.stack}
                  </pre>
                </details>
              )}
            </div>
          </main>
        </>
      );
    }

    return this.props.children;
  }
}
