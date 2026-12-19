import React from "react";
import StatusPanel from "./StatusPanel";

/** Keeps one broken page from blanking the app. `resetKey` clears the error on navigation. */
export default class ErrorBoundary extends React.Component<
  { children: React.ReactNode; resetKey: string },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    if (process.env.NODE_ENV !== "production") return;
    const body = JSON.stringify({ context: window.location.pathname, message: error.message });
    fetch("/api/errors", { method: "POST", headers: { "Content-Type": "application/json" }, body }).catch(() => undefined);
  }

  componentDidUpdate(prev: { resetKey: string }) {
    if (this.state.failed && prev.resetKey !== this.props.resetKey) this.setState({ failed: false });
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="flex min-h-screen items-center bg-charcoalBlack p-4">
        <StatusPanel tone="error" title="This page stopped working" onRetry={() => this.setState({ failed: false })}>
          <p>Your saved work is safe. Try again, or go back to the home page.</p>
        </StatusPanel>
      </main>
    );
  }
}
