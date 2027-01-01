import type { ComboInput, ComboResult, createCombo } from "./live.mjs";
export function mountCombo(
  root: HTMLElement,
  input: ComboInput,
  options?: {
    room?: string;
    connect?: (
      room: string,
    ) => Pick<BroadcastChannel, "postMessage" | "onmessage" | "close">;
    onChange?: (result: ComboResult) => void;
  },
): { store: ReturnType<typeof createCombo>; destroy: () => void };
