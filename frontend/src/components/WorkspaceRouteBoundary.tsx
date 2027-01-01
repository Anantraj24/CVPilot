import { Component, type ReactNode } from "react";
import { useLocation } from "react-router-dom";

class RouteBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) {
      return (
        <section className="panel form-stack" role="alert">
          <h2>This page could not open</h2>
          <p>
            Your saved workspace has not been cleared. Retry the page or use the
            navigation to continue.
          </p>
          <button
            className="secondary"
            onClick={() => this.setState({ failed: false })}
          >
            Retry page
          </button>
        </section>
      );
    }
    return this.props.children;
  }
}

export function WorkspaceRouteBoundary({ children }: { children: ReactNode }) {
  const location = useLocation();
  return (
    <RouteBoundary key={location.pathname + location.search}>
      {children}
    </RouteBoundary>
  );
}
