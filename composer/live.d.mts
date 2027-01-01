export const liveIds: readonly string[];
export const liveCards: readonly {
  id: string;
  title: string;
  words: string[];
  situation: string;
}[];
export function liveTitle(id: string, lang?: string): string;
type Row = { label: string; value: number; x: number; y: number; z: number };
export type ComboState = {
  rows: Row[];
  factor: number;
  limit: number;
  period: number;
  history: number[];
  cursor: number;
  selected: number[];
  links: [number, number][];
  score: number;
  level: number;
  note: string;
  step: number;
  reverse: boolean;
  feedback: "" | "ok" | "retry";
};
type Block =
  | { type: "button" | "input"; id: string; label: string }
  | { type: "text"; text: string }
  | {
      type: "table";
      label: string;
      columns: string[];
      rows: (string | number)[][];
    }
  | {
      type: "bar-chart";
      label: string;
      items: { label: string; value: number }[];
    };
type Screen = {
  version: 1;
  title: string;
  language: string;
  accent: string;
  blocks: Block[];
};
export type ComboInput = {
  id: string;
  language?: string;
  state?: Partial<Omit<ComboState, "rows">> & {
    rows?: (Pick<Row, "label" | "value"> & Partial<Row>)[];
  };
  action?: string;
  fields?: Record<string, string>;
};
export type ComboResult = {
  id: string;
  state: ComboState;
  screen: Screen;
  app: {
    version: 1;
    kind: "portable-app";
    combo: ComboInput;
    name: string;
    pages: { id: string; screen: Screen }[];
  };
};
export function runCombo(input: ComboInput): ComboResult;
export function createCombo(input: ComboInput): {
  getSnapshot: () => ComboResult;
  restore: (state: ComboState) => ComboResult;
  subscribe: (listener: () => void) => () => void;
  dispatch: (action: string, fields?: Record<string, string>) => ComboResult;
  switchTo: (id: string) => ComboResult;
};

export function comboSlots(
  stores: Record<string, ReturnType<typeof createCombo>>,
  render: (store: ReturnType<typeof createCombo>, slot: string) => unknown,
): { card: Record<string, () => unknown> };
