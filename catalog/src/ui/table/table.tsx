import { tableFeatures, useTable, type ColumnDef, type ReactTable, type Row, type TableFeatures } from "@tanstack/react-table";
import { useMemo, type ComponentType, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useLocale, type NumberFormat } from "@/lib/locale";

export type RowRecord = Record<string, unknown>;

export interface TableColumn<T extends RowRecord = RowRecord> {
  id: keyof T & string;
  label: string;
  /** Numbers align to the end. Dates are "YYYY-MM-DD" text. Default: "text". */
  format?: "text" | "date" | NumberFormat;
  /** Custom content. Sorting, search and export keep using the raw value. */
  render?: (row: T) => ReactNode;
  /** Default: numbers at the end, and the rest at the start. */
  align?: "start" | "center" | "end";
  /** Long texts use more than one line. Without it, the table scrolls sideways. */
  wrap?: boolean;
  /** Starts hidden. Needs the `columns` feature, which has the list to show it. */
  hidden?: boolean;
  /** For the `summary` feature. Default: numbers and money add up, and percentages have an average. */
  total?: "sum" | "average" | "none";
}

type AnyTable = ReactTable<TableFeatures, RowRecord>;
type AnyRow = Row<TableFeatures, RowRecord>;
type AnyColumnDef = ColumnDef<TableFeatures, RowRecord>;

export interface TableSlotProps {
  table: AnyTable;
  columns: TableColumn[];
  /** Name of the table. */
  label: string;
  onRowsChange?: (rows: RowRecord[]) => void;
  selectionActions?: TableProps<RowRecord>["selectionActions"];
}

/** A feature is a module: import it, pass it to `features`, and nothing else has to change. */
export interface TableFeature {
  id: string;
  /** Slots for TanStack Table's `tableFeatures()`. */
  engine?: TableFeatures;
  options?: Record<string, unknown>;
  column?: (definition: AnyColumnDef, column: TableColumn) => AnyColumnDef;
  Toolbar?: ComponentType<TableSlotProps>;
  Footer?: ComponentType<TableSlotProps>;
  /** Wraps the scroll area. Must not render inside the table element. */
  Frame?: ComponentType<TableSlotProps & { children: ReactNode }>;
  Heading?: ComponentType<{ table: AnyTable; columnId: string; children: ReactNode }>;
  /** Extra column before the data. */
  Leading?: { Head: ComponentType<{ table: AnyTable }>; Cell: ComponentType<{ row: AnyRow }> };
  Row?: ComponentType<{ row: AnyRow; className: string; index: number; columnCount: number; detail?: TableProps<RowRecord>["detail"]; children: ReactNode }>;
  /** Replaces the list of rows inside the table body. */
  Body?: ComponentType<{ table: AnyTable; columns: TableColumn[]; rows: AnyRow[]; columnCount: number; renderRow: (row: AnyRow, index: number) => ReactNode }>;
  /** Last lines, inside the table. `before` is how many cells come before the data. */
  Foot?: ComponentType<{ table: AnyTable; columns: TableColumn[]; before: number }>;
  scrollClassName?: string;
}

export interface TableProps<T extends RowRecord> {
  /** Names the table for screen readers. */
  label: string;
  columns: TableColumn<T>[];
  rows: T[];
  /** A stable, unique id. Never the position of the row. */
  getRowId: (row: T) => string;
  /** Define this list outside the component, so it keeps the same identity. */
  features?: TableFeature[];
  /** Called with the full list in its new order. */
  onRowsChange?: (rows: T[]) => void;
  /** Turns the first column into a button that opens the row. */
  onRowOpen?: (row: T) => void;
  /** Buttons for the selected rows. Needs the `select` feature. Rows hidden by a search are not included. */
  selectionActions?: (rows: T[]) => ReactNode;
  /** What the `expand` feature opens under a row. Default: the fields that are not columns. */
  detail?: (row: T) => ReactNode;
  /** Shown when there are no rows. */
  empty?: ReactNode;
  /** Every other row gets a background. */
  striped?: boolean;
  /** Marks a row that needs attention. Say why in one of its cells too: color alone is not enough. */
  toneOf?: (row: T) => "danger" | "warning" | "success" | undefined;
  /** New rows are on their way. The current ones stay, dimmed. */
  loading?: boolean;
  /** Any CSS height. The rows scroll inside, and the headings stay. */
  maxHeight?: string;
}

const tones = { danger: "bg-danger/8", warning: "bg-warning/8", success: "bg-success/8" };

const NONE: TableFeature[] = [];

/** Every row after search and sorting, on all pages. */
export function allRows(table: AnyTable): AnyRow[] {
  const paginated = table as AnyTable & { getPrePaginatedRowModel?: AnyTable["getRowModel"] };
  return (paginated.getPrePaginatedRowModel ?? table.getRowModel)().rows;
}

export const isNumeric = (column: TableColumn) => column.format === "number" || column.format === "currency" || column.format === "percent";

export function Table<T extends RowRecord>(props: TableProps<T>) {
  const { t, formatDate, formatNumber } = useLocale();
  // Features only see generic rows: this is the one place where the row type is dropped.
  const { label, columns, rows, getRowId, features = NONE, onRowsChange, onRowOpen, selectionActions, detail, empty, striped, toneOf, loading, maxHeight } = props as unknown as TableProps<RowRecord>;

  const engine = useMemo(() => tableFeatures(Object.assign({}, ...features.map((feature) => feature.engine))) as TableFeatures, [features]);
  const definitions = useMemo(
    () => columns.map((column) => {
      const definition: AnyColumnDef = {
        id: column.id,
        // `undefined` is how the engine recognizes a missing value.
        accessorFn: (row) => row[column.id] ?? undefined,
        header: column.label,
        cell: ({ row }) => {
          if (column.render) return column.render(row.original);
          const value = row.original[column.id];
          if (value === null || value === undefined || value === "") return "–";
          if (isNumeric(column)) return formatNumber(Number(value), column.format as NumberFormat);
          return column.format === "date" ? formatDate(String(value)) : String(value);
        },
      };
      return features.reduce<AnyColumnDef>((current, feature) => feature.column?.(current, column) ?? current, definition);
    }),
    [columns, features, formatDate, formatNumber],
  );
  const table = useTable({
    ...Object.assign({}, ...features.map((feature) => feature.options)),
    initialState: { ...Object.assign({}, ...features.map((feature) => feature.options?.initialState)), columnVisibility: Object.fromEntries(columns.filter((column) => column.hidden).map((column) => [column.id, false])) },
    features: engine, columns: definitions, data: rows, getRowId,
  }) as unknown as AnyTable;

  const slot: TableSlotProps = { table, columns, label, onRowsChange, selectionActions };
  const leading = features.flatMap((feature) => (feature.Leading ? [{ id: feature.id, ...feature.Leading }] : []));
  const headings = features.flatMap((feature) => feature.Heading ?? []);
  const RowElement = features.find((feature) => feature.Row)?.Row;
  const Body = features.find((feature) => feature.Body)?.Body;
  const visible = table.getRowModel().rows;
  const byId = new Map(columns.map((column) => [column.id, column]));
  const edge = (id: string) => {
    const column = byId.get(id)!;
    const numeric = isNumeric(column);
    return cn({ start: "text-start", center: "text-center", end: "text-end" }[column.align ?? (numeric ? "end" : "start")], numeric && "tabular-nums", column.wrap && "min-w-48 whitespace-normal");
  };
  const sizes = (table.state as { columnSizing?: Record<string, number> }).columnSizing;

  function renderRow(row: AnyRow, index: number) {
    const tone = toneOf?.(row.original);
    const className = cn("border-b border-border last:border-0 hover:bg-subtle/60", striped && index % 2 === 1 && "bg-subtle/40", tone && tones[tone]);
    // Only the `columns` feature can hide a cell.
    const visibleCells = (row as AnyRow & { getVisibleCells?: AnyRow["getAllCells"] }).getVisibleCells?.() ?? row.getAllCells();
    const cells = (
      <>
        {leading.map(({ id, Cell }) => <td key={id} className="w-10 py-row ps-3"><Cell row={row} /></td>)}
        {visibleCells.map((cell, position) => <td key={cell.id} data-label={byId.get(cell.column.id)!.label} data-first={position === 0 || undefined} className={cn("px-3 py-row", edge(cell.column.id))}>{onRowOpen && cell.column.id === columns[0].id
          ? <button type="button" onClick={() => onRowOpen(row.original)} className="rounded-sm py-1 text-start font-medium underline underline-offset-4"><table.FlexRender cell={cell} /></button>
          : <table.FlexRender cell={cell} />}</td>)}
      </>
    );
    return RowElement
      ? <RowElement key={row.id} row={row} index={index} className={className} columnCount={count} detail={detail}>{cells}</RowElement>
      : <tr key={row.id} className={className}>{cells}</tr>;
  }

  const count = table.getHeaderGroups()[0].headers.length + leading.length;
  const feet = features.filter((feature) => feature.Foot);
  let content = (
    <div role="region" aria-label={label} tabIndex={0} aria-busy={loading || undefined} style={{ maxHeight }} className={cn("overflow-auto rounded-lg border border-border transition-opacity", loading && "opacity-60", ...features.map((feature) => feature.scrollClassName))}>
      <table aria-rowcount={Body ? visible.length + 1 : undefined} className="w-full text-sm text-foreground">
        <caption className="sr-only">{label}</caption>
        <thead className="sticky top-0 z-10 bg-card">
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id} className="border-b border-border">
              {leading.map(({ id, Head }) => <th key={id} scope="col" className="w-10 py-row ps-3 text-start"><Head table={table} /></th>)}
              {group.headers.map((header, position) => {
                const sorted = (header.column as { getIsSorted?: () => false | "asc" | "desc" }).getIsSorted?.();
                return (
                  <th key={header.id} scope="col" data-first={position === 0 || undefined} style={{ width: sizes?.[header.column.id] }} aria-sort={sorted ? (sorted === "asc" ? "ascending" : "descending") : undefined} className={cn("relative px-3 py-row text-xs font-medium text-muted-foreground", edge(header.column.id), "whitespace-nowrap")}>
                    {headings.reduce<ReactNode>((children, Heading) => <Heading table={table} columnId={header.column.id}>{children}</Heading>, byId.get(header.column.id)!.label)}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {visible.length === 0
            ? <tr><td colSpan={count}>{empty ?? <p className="px-4 py-10 text-center text-muted-foreground">{t("noResults")}</p>}</td></tr>
            : Body ? <Body table={table} columns={columns} rows={visible} columnCount={count} renderRow={renderRow} /> : visible.map(renderRow)}
        </tbody>
        {visible.length > 0 && feet.length > 0 && <tfoot className="border-t border-border font-medium">{feet.map(({ id, Foot }) => Foot && <Foot key={id} table={table} columns={columns} before={leading.length} />)}</tfoot>}
      </table>
    </div>
  );
  for (const { Frame, id } of features) if (Frame) content = <Frame key={id} {...slot}>{content}</Frame>;

  const toolbars = features.filter((feature) => feature.Toolbar);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      {toolbars.length > 0 && <div className="flex flex-wrap items-center gap-2">{toolbars.map(({ id, Toolbar }) => Toolbar && <Toolbar key={id} {...slot} />)}</div>}
      {content}
      {features.map(({ id, Footer }) => Footer && <Footer key={id} {...slot} />)}
    </div>
  );
}
