/** Spreadsheets expect ";" where the comma separates decimals. */
export function toCsv(header: string[], rows: unknown[][], locale: string) {
  const decimal = new Intl.NumberFormat(locale).formatToParts(1.1).find((part) => part.type === "decimal")?.value ?? ".";
  const separator = decimal === "," ? ";" : ",";
  const cell = (value: unknown) => {
    let text = String(value ?? "");
    if (typeof value === "number") text = text.replace(".", decimal);
    // Text that looks like a formula would run when the file is opened.
    else if (/^[=@\t\r]|^[+-](?![\d\s().,-]*$)/.test(text)) text = `'${text}`;
    return /["\r\n]/.test(text) || text.includes(separator) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return [header, ...rows].map((row) => row.map(cell).join(separator)).join("\r\n");
}

export function downloadCsv(name: string, header: string[], rows: unknown[][], locale: string) {
  // The byte order mark tells Excel that the file is UTF-8.
  const url = URL.createObjectURL(new Blob(["\uFEFF", toCsv(header, rows, locale)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-") || "table"}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
