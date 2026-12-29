import { Component, type ReactNode } from "react";
import { Alert } from "@/ui/alert/alert";

/** Holds a piece of your own code. If it breaks in the browser, only this place shows it. */
export class Code extends Component<{ name: string; children: ReactNode }, { error?: Error }> {
  state: { error?: Error } = {};
  static getDerivedStateFromError = (error: Error) => ({ error });
  render() {
    return this.state.error ? <Alert tone="danger" title={`src/code/${this.props.name}.tsx`}>{this.state.error.message}</Alert> : this.props.children;
  }
}
