import type { ReactNode } from "react";

// Parts a screen can receive. They live apart from the parts, so a screen without them does not bring their packages.

export interface SplitPanelProps {
  /** The chosen sizes are kept in this browser under this name. */
  id: string;
  start: ReactNode;
  /** Without it, `start` takes all the room. On small screens it takes the place of `start`. */
  end?: ReactNode;
  /** Fills the height of the parent, and each side scrolls on its own. */
  fill?: boolean;
}

export interface PresenceProps {
  /** When it changes, the old content leaves and the new one enters. */
  id: string;
  /** Without content, what was there leaves. */
  children?: ReactNode;
  /** The new content waits for the old one to leave. Use it for whole screens. */
  wait?: boolean;
  /** Also animates what is there from the start. */
  appear?: boolean;
  className?: string;
}
